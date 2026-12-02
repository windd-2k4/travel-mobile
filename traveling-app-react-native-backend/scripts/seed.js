const mongoose = require('mongoose');
const config = require('../src/config/config');
const { seedDemoAccounts } = require('./demoAccounts');
const { User, Tour, Hotel, Booking, Review, Service, Notification } = require('../src/models');

const images = {
  mountain: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200',
  sapa: 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=1200',
  halong: 'https://images.unsplash.com/photo-1583417319070-4a69db38a482?w=1200',
  beach: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1200',
};

const upsert = async (Model, filter, data) => {
  return Model.findOneAndUpdate(
    filter,
    { $set: data },
    {
      new: true,
      upsert: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    }
  );
};

const seedUser = async (data) => {
  let user = await User.findOne({ email: data.email });
  if (!user) {
    user = new User(data);
  } else {
    user.name = data.name;
    user.role = data.role;
    user.isEmailVerified = data.isEmailVerified;
    user.password = data.password;
  }
  return user.save();
};

const seed = async () => {
  await mongoose.connect(config.mongoose.url, config.mongoose.options);

  const { admin, customer } = await seedDemoAccounts();
  const secondCustomer = await seedUser({
    name: 'Trần Hoàng Nam',
    email: 'nam@travel-mobile.local',
    password: 'User1234',
    role: 'user',
    isEmailVerified: true,
  });

  const daNangHotel = await upsert(
    Hotel,
    {
      name: 'Fusion Resort Đà Nẵng',
      city: 'Đà Nẵng',
    },
    {
      address: 'Trường Sa, Ngũ Hành Sơn, Đà Nẵng',
      description: 'Khu nghỉ dưỡng ven biển với không gian yên tĩnh và dịch vụ spa.',
      rating: 4.8,
      pricePerNight: 1300000,
      amenities: ['Hồ bơi', 'Bữa sáng', 'Spa', 'Wi-Fi miễn phí'],
      images: [images.beach],
      contactInfo: { phone: '0236 123 4567', email: 'danang@travel-mobile.local' },
    }
  );
  const sapaHotel = await upsert(
    Hotel,
    {
      name: 'Sapa Highland Resort',
      city: 'Sa Pa',
    },
    {
      address: 'Mường Hoa, Sa Pa, Lào Cai',
      description: 'Resort trên sườn núi với tầm nhìn thung lũng Mường Hoa.',
      rating: 4.7,
      pricePerNight: 1500000,
      amenities: ['View núi', 'Nhà hàng', 'Xe đưa đón', 'Wi-Fi miễn phí'],
      images: [images.sapa],
      contactInfo: { phone: '0214 234 5678', email: 'sapa@travel-mobile.local' },
    }
  );
  const halongHotel = await upsert(
    Hotel,
    {
      name: 'Vinpearl Resort Hạ Long',
      city: 'Hạ Long',
    },
    {
      address: 'Đảo Rều, Bãi Cháy, Hạ Long, Quảng Ninh',
      description: 'Khách sạn nghỉ dưỡng bên vịnh, phù hợp cho gia đình và nhóm bạn.',
      rating: 4.6,
      pricePerNight: 1700000,
      amenities: ['Bãi biển riêng', 'Hồ bơi', 'Nhà hàng', 'Phòng gym'],
      images: [images.halong],
      contactInfo: { phone: '0203 345 6789', email: 'halong@travel-mobile.local' },
    }
  );
  const hueHotel = await upsert(
    Hotel,
    {
      name: 'Silk Path Grand Huế',
      city: 'Huế',
    },
    {
      address: 'Lê Lợi, Thành phố Huế',
      description: 'Khách sạn trung tâm, thuận tiện tham quan Đại Nội và sông Hương.',
      rating: 4.5,
      pricePerNight: 1100000,
      amenities: ['Bữa sáng', 'Hồ bơi', 'Nhà hàng', 'Đưa đón sân bay'],
      images: [images.mountain],
      contactInfo: { phone: '0234 456 7890', email: 'hue@travel-mobile.local' },
    }
  );

  const airportTransfer = await upsert(
    Service,
    {
      name: 'Đưa đón sân bay',
    },
    {
      description: 'Xe riêng đón và trả khách tại sân bay hoặc nhà ga.',
      price: 250000,
      type: 'transport',
    }
  );
  const localGuide = await upsert(
    Service,
    {
      name: 'Hướng dẫn viên địa phương',
    },
    {
      description: 'Đồng hành và giới thiệu văn hóa, lịch sử tại điểm đến.',
      price: 500000,
      type: 'guide',
    }
  );
  const buffet = await upsert(
    Service,
    {
      name: 'Combo ẩm thực địa phương',
    },
    {
      description: 'Thưởng thức các món đặc sản theo thực đơn địa phương.',
      price: 300000,
      type: 'food',
    }
  );
  const cableCar = await upsert(
    Service,
    {
      name: 'Vé cáp treo Fansipan',
    },
    {
      description: 'Vé khứ hồi tham quan đỉnh Fansipan.',
      price: 750000,
      type: 'ticket',
    }
  );
  const cruise = await upsert(
    Service,
    {
      name: 'Du thuyền tham quan vịnh',
    },
    {
      description: 'Vé du thuyền nửa ngày khám phá các điểm đẹp trên vịnh.',
      price: 650000,
      type: 'ticket',
    }
  );

  const daNangTour = await upsert(
    Tour,
    {
      name: 'Đà Nẵng - Hội An 4 ngày 3 đêm',
      destination: 'Đà Nẵng - Hội An',
    },
    {
      description: 'Khám phá biển Mỹ Khê, phố cổ Hội An và những món ngon miền Trung.',
      duration: '4 ngày 3 đêm',
      durationDays: 4,
      category: 'beach',
      pricePerPerson: 4500000,
      itinerary: [
        { day: 1, activities: ['Đón tại sân bay', 'Nhận phòng', 'Biển Mỹ Khê'] },
        { day: 2, activities: ['Bà Nà Hills', 'Cầu Vàng', 'Tự do buổi tối'] },
        { day: 3, activities: ['Phố cổ Hội An', 'Rừng dừa Bảy Mẫu', 'Thả đèn hoa đăng'] },
        { day: 4, activities: ['Mua đặc sản', 'Trả phòng', 'Tiễn sân bay'] },
      ],
      images: [images.beach],
      includedServices: ['Xe đưa đón', 'Hướng dẫn viên', 'Bữa sáng khách sạn'],
      hotels: [daNangHotel._id],
      departures: [
        { startDate: new Date('2027-01-15T00:00:00.000Z'), endDate: new Date('2027-01-18T00:00:00.000Z'), capacity: 24 },
        { startDate: new Date('2027-02-12T00:00:00.000Z'), endDate: new Date('2027-02-15T00:00:00.000Z'), capacity: 24 },
        { startDate: new Date('2027-03-12T00:00:00.000Z'), endDate: new Date('2027-03-15T00:00:00.000Z'), capacity: 30 },
      ],
    }
  );
  const sapaTour = await upsert(
    Tour,
    {
      name: 'Sapa - Fansipan 5 ngày 4 đêm',
      destination: 'Sa Pa',
    },
    {
      description: 'Chinh phục Fansipan, ngắm ruộng bậc thang và trải nghiệm văn hóa bản địa.',
      duration: '5 ngày 4 đêm',
      durationDays: 5,
      category: 'mountain',
      pricePerPerson: 5200000,
      itinerary: [
        { day: 1, activities: ['Đến Sa Pa', 'Nhận phòng', 'Chợ đêm Sa Pa'] },
        { day: 2, activities: ['Bản Cát Cát', 'Thác Tiên Sa', 'Ẩm thực Tây Bắc'] },
        { day: 3, activities: ['Fansipan', 'Cáp treo', 'Tự do khám phá thị trấn'] },
        { day: 4, activities: ['Thung lũng Mường Hoa', 'Bản Tả Van', 'Giao lưu văn hóa'] },
        { day: 5, activities: ['Mua đặc sản', 'Trả phòng', 'Về Hà Nội'] },
      ],
      images: [images.sapa, images.mountain],
      includedServices: ['Xe limousine', 'Bữa sáng', 'Hướng dẫn viên địa phương'],
      hotels: [sapaHotel._id],
      departures: [
        { startDate: new Date('2027-02-10T00:00:00.000Z'), endDate: new Date('2027-02-14T00:00:00.000Z'), capacity: 18 },
        { startDate: new Date('2027-03-10T00:00:00.000Z'), endDate: new Date('2027-03-14T00:00:00.000Z'), capacity: 18 },
        { startDate: new Date('2027-04-07T00:00:00.000Z'), endDate: new Date('2027-04-11T00:00:00.000Z'), capacity: 20 },
      ],
    }
  );
  const halongTour = await upsert(
    Tour,
    {
      name: 'Vịnh Hạ Long 3 ngày 2 đêm',
      destination: 'Hạ Long',
    },
    {
      description: 'Du thuyền giữa những đảo đá kỳ vĩ và khám phá hang động trên vịnh.',
      duration: '3 ngày 2 đêm',
      durationDays: 3,
      category: 'family',
      pricePerPerson: 3900000,
      itinerary: [
        { day: 1, activities: ['Hà Nội - Hạ Long', 'Lên du thuyền', 'Hoàng hôn trên vịnh'] },
        { day: 2, activities: ['Hang Sửng Sốt', 'Chèo kayak', 'Lớp nấu ăn trên tàu'] },
        { day: 3, activities: ['Bình minh', 'Bữa sáng', 'Về Hà Nội'] },
      ],
      images: [images.halong],
      includedServices: ['Du thuyền 4 sao', 'Các bữa ăn trên tàu', 'Kayak'],
      hotels: [halongHotel._id],
      departures: [
        { startDate: new Date('2027-01-25T00:00:00.000Z'), endDate: new Date('2027-01-27T00:00:00.000Z'), capacity: 20 },
        { startDate: new Date('2027-02-22T00:00:00.000Z'), endDate: new Date('2027-02-24T00:00:00.000Z'), capacity: 20 },
        { startDate: new Date('2027-03-22T00:00:00.000Z'), endDate: new Date('2027-03-24T00:00:00.000Z'), capacity: 24 },
      ],
    }
  );
  const hueTour = await upsert(
    Tour,
    {
      name: 'Di sản Huế - Phong Nha 4 ngày 3 đêm',
      destination: 'Huế - Phong Nha',
    },
    {
      description: 'Hành trình qua cố đô Huế, động Phong Nha và những di sản miền Trung.',
      duration: '4 ngày 3 đêm',
      durationDays: 4,
      category: 'heritage',
      pricePerPerson: 4800000,
      itinerary: [
        { day: 1, activities: ['Đại Nội Huế', 'Chùa Thiên Mụ', 'Sông Hương'] },
        { day: 2, activities: ['Lăng Khải Định', 'Lăng Minh Mạng', 'Ẩm thực cung đình'] },
        { day: 3, activities: ['Động Phong Nha', 'Sông Son', 'Tự do buổi tối'] },
        { day: 4, activities: ['Chợ Đông Ba', 'Mua đặc sản', 'Tiễn sân bay'] },
      ],
      images: [images.mountain],
      includedServices: ['Xe du lịch', 'Vé tham quan', 'Bữa sáng'],
      hotels: [hueHotel._id],
      departures: [
        { startDate: new Date('2027-01-20T00:00:00.000Z'), endDate: new Date('2027-01-23T00:00:00.000Z'), capacity: 20 },
        { startDate: new Date('2027-02-17T00:00:00.000Z'), endDate: new Date('2027-02-20T00:00:00.000Z'), capacity: 20 },
        { startDate: new Date('2027-03-17T00:00:00.000Z'), endDate: new Date('2027-03-20T00:00:00.000Z'), capacity: 20 },
      ],
    }
  );

  const daNangStart = new Date('2027-01-15T00:00:00.000Z');
  const daNangEnd = new Date('2027-01-18T00:00:00.000Z');
  const daNangBooking = await upsert(
    Booking,
    {
      userId: customer._id,
      tourId: daNangTour._id,
      startDate: daNangStart,
    },
    {
      hotelId: daNangHotel._id,
      services: [airportTransfer._id, buffet._id],
      numberOfPeople: 2,
      startDate: daNangStart,
      endDate: daNangEnd,
      totalPrice: 13450000,
      status: 'confirmed',
      paymentStatus: 'paid',
    }
  );
  const sapaStart = new Date('2027-02-10T00:00:00.000Z');
  const sapaEnd = new Date('2027-02-14T00:00:00.000Z');
  const sapaBooking = await upsert(
    Booking,
    {
      userId: customer._id,
      tourId: sapaTour._id,
      startDate: sapaStart,
    },
    {
      hotelId: sapaHotel._id,
      services: [localGuide._id, cableCar._id],
      numberOfPeople: 1,
      startDate: sapaStart,
      endDate: sapaEnd,
      totalPrice: 12450000,
      status: 'pending',
      paymentStatus: 'unpaid',
    }
  );
  const halongStart = new Date('2027-01-25T00:00:00.000Z');
  const halongEnd = new Date('2027-01-27T00:00:00.000Z');
  const halongBooking = await upsert(
    Booking,
    {
      userId: secondCustomer._id,
      tourId: halongTour._id,
      startDate: halongStart,
    },
    {
      hotelId: halongHotel._id,
      services: [cruise._id],
      numberOfPeople: 2,
      startDate: halongStart,
      endDate: halongEnd,
      totalPrice: 11850000,
      status: 'completed',
      paymentStatus: 'paid',
    }
  );

  await upsert(
    Review,
    {
      userId: customer._id,
      targetType: 'tour',
      targetId: daNangTour._id,
    },
    {
      rating: 5,
      comment: 'Lịch trình hợp lý, hướng dẫn viên nhiệt tình và cảnh biển rất đẹp.',
    }
  );
  await upsert(
    Review,
    {
      userId: secondCustomer._id,
      targetType: 'tour',
      targetId: halongTour._id,
    },
    {
      rating: 4,
      comment: 'Du thuyền sạch đẹp, đồ ăn ổn và lịch trình vừa phải.',
    }
  );
  await upsert(
    Review,
    {
      userId: customer._id,
      targetType: 'hotel',
      targetId: daNangHotel._id,
    },
    {
      rating: 5,
      comment: 'Phòng sạch, nhân viên thân thiện và vị trí gần biển.',
    }
  );

  await upsert(
    Notification,
    {
      userId: customer._id,
      type: 'booking',
      relatedId: daNangBooking._id,
    },
    {
      title: '✅ Booking được xác nhận',
      message: 'Booking Đà Nẵng - Hội An của bạn đã được xác nhận.',
      relatedType: 'booking',
      priority: 'high',
      isRead: false,
      data: { bookingId: daNangBooking._id.toString() },
    }
  );
  await upsert(
    Notification,
    {
      userId: customer._id,
      type: 'booking',
      relatedId: sapaBooking._id,
    },
    {
      title: '🎉 Đặt tour thành công!',
      message: 'Bạn đã đặt tour Sapa - Fansipan thành công.',
      relatedType: 'booking',
      priority: 'normal',
      isRead: false,
      data: { bookingId: sapaBooking._id.toString() },
    }
  );
  await upsert(
    Notification,
    {
      userId: secondCustomer._id,
      type: 'promotion',
      title: '🎊 Ưu đãi đặc biệt cho mùa du lịch',
    },
    {
      message: 'Giảm 10% cho các tour miền Trung trong tháng này.',
      priority: 'normal',
      isRead: false,
      data: { code: 'TRAVEL10', discountPercent: 10 },
    }
  );

  console.log('Seed completed successfully.');
  console.table({
    users: await User.countDocuments(),
    tours: await Tour.countDocuments(),
    hotels: await Hotel.countDocuments(),
    services: await Service.countDocuments(),
    bookings: await Booking.countDocuments(),
    reviews: await Review.countDocuments(),
    notifications: await Notification.countDocuments(),
    adminEmail: admin.email,
    customerEmail: customer.email,
  });
  console.log('Demo login credentials are configured via SEED_* variables in the backend .env.');
};

seed()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
