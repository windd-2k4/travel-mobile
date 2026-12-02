const https = require('https');
const { Tour, ChatConversation, AiUsage } = require('../models');
const tourService = require('./tour.service');
const config = require('../config/config');
const logger = require('../config/logger');

const retrievalCache = new Map();
const RETRIEVAL_TTL_MS = 60 * 1000;
const MAX_CACHE_ENTRIES = 100;

const suggestions = ['Tour biển còn chỗ dưới 5 triệu', 'Tìm tour cho 2 người', 'So sánh tour nổi bật', 'Hướng dẫn đặt tour'];
const normalize = (value) =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
const money = (value) => `${new Intl.NumberFormat('vi-VN').format(value)} đ`;
const getStatus = () => ({ mode: config.chat.apiKey ? 'gemini' : 'catalog', suggestions });

const cached = async (key, loader) => {
  const existing = retrievalCache.get(key);
  if (existing && existing.expiresAt > Date.now()) return existing.value;
  const value = await loader();
  if (retrievalCache.size >= MAX_CACHE_ENTRIES) retrievalCache.delete(retrievalCache.keys().next().value);
  retrievalCache.set(key, { value, expiresAt: Date.now() + RETRIEVAL_TTL_MS });
  return value;
};

const extractIntent = async (message, knownDestinations) => {
  const normalized = normalize(message);
  const destinations = knownDestinations || (typeof Tour.distinct === 'function' ? await Tour.distinct('destination') : []);
  const destination = destinations.find((item) => {
    const value = normalize(item);
    return value.split(/\s*[-–,]\s*/).some((part) => normalized.includes(part));
  });
  // Input is capped by route validation, so these expressions remain bounded.
  const budgetMatch = normalized.match(
    /(?:duoi|toi da|khong qua|ngan sach)?\s*(\d+(?:[.,]\d+)?)\s*(trieu|tr|k|nghin|vnd|dong)/
  );
  let maxPrice;
  if (budgetMatch) {
    const unit = budgetMatch[2];
    const multiplier = /^(trieu|tr)$/.test(unit) ? 1000000 : /^(k|nghin)$/.test(unit) ? 1000 : 1;
    maxPrice = Number(budgetMatch[1].replace(',', '.')) * multiplier;
  }
  const peopleMatch = normalized.match(/(\d{1,3})\s*(?:nguoi|khach)/);
  const isoDate = normalized.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
  const localDate = normalized.match(/\b(\d{1,2})[/-](\d{1,2})[/-](20\d{2})\b/);
  const date = isoDate
    ? isoDate[1]
    : localDate
    ? `${localDate[3]}-${localDate[2].padStart(2, '0')}-${localDate[1].padStart(2, '0')}`
    : undefined;
  const categories = {
    bien: 'beach',
    nui: 'mountain',
    'di san': 'heritage',
    'thanh pho': 'city',
    'mao hiem': 'adventure',
    'gia dinh': 'family',
  };
  const category = Object.keys(categories).find((key) => normalized.includes(key));
  return {
    destination,
    maxPrice,
    people: peopleMatch ? Number(peopleMatch[1]) : undefined,
    date,
    category: category ? categories[category] : undefined,
    availableOnly: true,
  };
};

const selectTours = (tours, message, history = []) => {
  const current = normalize(message);
  const budget = current.match(/(\d+(?:[.,]\d+)?)\s*(trieu|tr|k|nghin)/);
  let matches = tours;
  if (budget) {
    const multiplier = /^(trieu|tr)$/.test(budget[2]) ? 1000000 : 1000;
    matches = matches.filter((tour) => tour.pricePerPerson <= Number(budget[1].replace(',', '.')) * multiplier);
  }
  const destinations = [...new Set(tours.map((tour) => tour.destination).filter(Boolean))];
  const currentDestination = destinations.find((destination) => current.includes(normalize(destination)));
  const conversation = normalize(history.map((turn) => turn.content).join(' '));
  const previousDestination = [...destinations]
    .reverse()
    .find((destination) => conversation.includes(normalize(destination)));
  const destination = currentDestination || previousDestination;
  if (destination) matches = matches.filter((tour) => tour.destination === destination);
  return matches.sort((a, b) => a.pricePerPerson - b.pricePerPerson);
};

const generate = (system, contents) =>
  new Promise((resolve, reject) => {
    const body = JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents,
      generationConfig: {
        temperature: 0.35,
        maxOutputTokens: 1200,
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: { reply: { type: 'STRING' }, tourIds: { type: 'ARRAY', items: { type: 'STRING' } } },
          required: ['reply', 'tourIds'],
        },
      },
      safetySettings: [
        'HARM_CATEGORY_HARASSMENT',
        'HARM_CATEGORY_HATE_SPEECH',
        'HARM_CATEGORY_SEXUALLY_EXPLICIT',
        'HARM_CATEGORY_DANGEROUS_CONTENT',
      ].map((category) => ({ category, threshold: 'BLOCK_MEDIUM_AND_ABOVE' })),
    });
    const request = https.request(
      `https://generativelanguage.googleapis.com/v1beta/models/${config.chat.model}:generateContent`,
      { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': config.chat.apiKey } },
      (response) => {
        let data = '';
        response.setEncoding('utf8');
        response.on('error', reject);
        response.on('data', (chunk) => {
          data += chunk;
          if (data.length > 128000) request.destroy(new Error('response_too_large'));
        });
        response.on('end', () => {
          if (response.statusCode !== 200) return reject(new Error(`provider_${response.statusCode}`));
          try {
            const result = JSON.parse(data);
            const candidate = (result.candidates || [])[0];
            if (!candidate || candidate.finishReason !== 'STOP') throw new Error('provider_incomplete');
            const output = JSON.parse(
              candidate.content.parts
                .filter((part) => part.text && !part.thought)
                .map((part) => part.text)
                .join('')
            );
            if (!output.reply || !Array.isArray(output.tourIds)) throw new Error('provider_invalid_output');
            resolve(output);
          } catch (error) {
            reject(new Error('provider_invalid_output'));
          }
        });
      }
    );
    const deadline = setTimeout(() => request.destroy(new Error('provider_timeout')), config.chat.timeoutMs);
    request.on('close', () => clearTimeout(deadline));
    request.on('error', reject);
    request.end(body);
  });

const catalogReply = (message, matches) => {
  if (/dat tour|dat cho|thanh toan/.test(normalize(message))) {
    return 'Bạn chọn tour, đợt khởi hành và số người; sau đó chọn khách sạn/dịch vụ, kiểm tra tổng tiền rồi xác nhận. Tripi có thể mở đúng tour để bạn tiếp tục.';
  }
  if (!matches.length) return 'Tripi chưa tìm thấy đợt khởi hành còn đủ chỗ. Bạn thử đổi ngày, ngân sách hoặc điểm đến nhé.';
  return `Tripi tìm thấy ${matches.length} lựa chọn còn chỗ. Phù hợp nhất là ${matches
    .slice(0, 3)
    .map((tour) => `${tour.name} (${money(tour.pricePerPerson)}/người)`)
    .join(', ')}. Bạn có thể xem, đặt hoặc đưa vào bảng so sánh ngay bên dưới.`;
};

const toCard = (tour) => ({
  id: String(tour.id || tour._id),
  name: tour.name,
  destination: tour.destination,
  duration: tour.duration,
  pricePerPerson: tour.pricePerPerson,
  image: (tour.images || [])[0],
  rating: tour.rating,
  reviewCount: tour.reviewCount,
  nextDeparture: tour.nextDeparture,
  actions: ['view', 'book', 'compare'],
});

const recordUsage = async (data) => {
  try {
    await AiUsage.create(data);
  } catch (error) {
    logger.warn('Tripi: could not record usage metrics');
  }
};

const respond = async (message, history = [], context = {}) => {
  const startedAt = Date.now();
  let candidates;
  if (typeof Tour.distinct === 'function') {
    const destinations = await cached('destinations', () => Tour.distinct('destination'));
    const previousIntent = await extractIntent(history.map((turn) => turn.content).join(' '), destinations);
    const currentIntent = await extractIntent(message, destinations);
    const intent = {
      ...previousIntent,
      ...Object.fromEntries(Object.entries(currentIntent).filter(([, value]) => value !== undefined)),
    };
    intent.availableOnly = true;
    const result = await cached(`tours:${JSON.stringify(intent)}`, () =>
      tourService.searchTours(intent, { limit: 12, page: 1, sortBy: 'rating:desc' })
    );
    candidates = result.results;
  } else {
    // Lightweight fallback for isolated adapters/tests that expose only find().
    const catalog = await Tour.find({})
      .select('name destination duration pricePerPerson images')
      .sort({ pricePerPerson: 1 })
      .limit(50)
      .lean();
    candidates = selectTours(catalog, message, history).slice(0, 12);
  }
  let reply = catalogReply(message, candidates);
  let recommended = candidates.slice(0, 3);
  let mode = 'catalog';
  let errorCode;
  let notice = 'Tripi đang tư vấn từ lịch khởi hành và số chỗ trong hệ thống.';
  if (config.chat.apiKey) {
    try {
      const catalog = candidates.map((tour) => ({
        id: tour.id,
        name: tour.name,
        destination: tour.destination,
        duration: tour.duration,
        pricePerPerson: tour.pricePerPerson,
        rating: tour.rating,
        nextDeparture: tour.nextDeparture,
      }));
      const system = `Bạn là Tripi, trợ lý của Travel Mobile. Trả lời tiếng Việt ngắn gọn, thân thiện.
Chỉ gợi ý tour trong CATALOG; các tour này đã được server lọc theo lịch và số chỗ. Không bịa giá, chỗ, lịch, khuyến mãi hay chính sách.
Nếu thiếu ngày, số người, ngân sách hoặc điểm đến thì hỏi thêm đúng một câu. Không đặt tour hay thanh toán thay khách.
Trả JSON gồm reply và tối đa 3 tourIds thuộc CATALOG. CATALOG: ${JSON.stringify(catalog)}`;
      const turns = [...history.slice(-10), { role: 'user', content: message }];
      const contents = [];
      turns.forEach((turn) => {
        const role = turn.role === 'assistant' ? 'model' : 'user';
        if (!contents.length && role === 'model') return;
        const last = contents[contents.length - 1];
        if (last && last.role === role) last.parts.push({ text: turn.content });
        else contents.push({ role, parts: [{ text: turn.content }] });
      });
      const generated = await generate(system, contents);
      reply = generated.reply.trim().slice(0, 8000);
      recommended = candidates.filter((tour) => generated.tourIds.includes(String(tour.id || tour._id))).slice(0, 3);
      mode = 'gemini';
      notice = 'Nội dung do AI hỗ trợ. Hãy kiểm tra lịch, số chỗ và tổng tiền trước khi đặt.';
    } catch (error) {
      errorCode = error.message.startsWith('provider_') ? error.message : 'provider_error';
      logger.warn(`Tripi: Gemini unavailable (${errorCode}); using catalog mode`);
      notice = 'Gemini tạm thời gián đoạn. Tripi đang dùng dữ liệu tour trực tiếp.';
    }
  }
  const estimatedInputTokens = Math.ceil((message.length + JSON.stringify(candidates).length) / 4);
  const estimatedOutputTokens = Math.ceil(reply.length / 4);
  const inputRate = Number(process.env.GEMINI_INPUT_USD_PER_1M || 0);
  const outputRate = Number(process.env.GEMINI_OUTPUT_USD_PER_1M || 0);
  await recordUsage({
    userId: context.userId,
    mode,
    success: !errorCode,
    durationMs: Date.now() - startedAt,
    estimatedInputTokens,
    estimatedOutputTokens,
    estimatedCostUsd: (estimatedInputTokens * inputRate + estimatedOutputTokens * outputRate) / 1000000,
    errorCode,
  });
  return { reply, mode, notice, suggestions, tours: recommended.map(toCard) };
};

const getHistory = async (userId) => {
  const conversation = await ChatConversation.findOne({ userId }).lean();
  return conversation ? conversation.messages.slice(-40) : [];
};

const respondForUser = async (userId, message) => {
  const stored = await getHistory(userId);
  const history = stored.slice(-10).map(({ role, content }) => ({ role, content }));
  const result = await respond(message, history, { userId });
  await ChatConversation.findOneAndUpdate(
    { userId },
    {
      $push: {
        messages: {
          $each: [
            { role: 'user', content: message },
            { role: 'assistant', content: result.reply, tourIds: result.tours.map((tour) => tour.id) },
          ],
          $slice: -40,
        },
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  return result;
};

const clearHistory = async (userId) => ChatConversation.deleteOne({ userId });

const getMetrics = async () => {
  const [summary] = await AiUsage.aggregate([
    { $match: { createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } } },
    {
      $group: {
        _id: null,
        requests: { $sum: 1 },
        errors: { $sum: { $cond: ['$success', 0, 1] } },
        averageDurationMs: { $avg: '$durationMs' },
        estimatedInputTokens: { $sum: '$estimatedInputTokens' },
        estimatedOutputTokens: { $sum: '$estimatedOutputTokens' },
        estimatedCostUsd: { $sum: '$estimatedCostUsd' },
      },
    },
  ]);
  return (
    summary || {
      requests: 0,
      errors: 0,
      averageDurationMs: 0,
      estimatedInputTokens: 0,
      estimatedOutputTokens: 0,
      estimatedCostUsd: 0,
    }
  );
};

module.exports = { getStatus, respond, respondForUser, getHistory, clearHistory, getMetrics, selectTours, extractIntent };
