# Change to the directory containing this script
$ProjectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location -Path $ProjectRoot

# Start Expo with clear cache
npx expo start --clear
