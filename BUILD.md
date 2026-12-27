# راهنمای ساخت APK

## روش اول: استفاده از GitHub Actions (پیشنهادی)

1. تغییرات را commit و push کنید:
```bash
git add .
git commit -m "Fix UI issues"
git push
```

2. فایل APK به صورت خودکار ساخته می‌شود و در بخش Actions قابل دانلود است.

## روش دوم: Build محلی

### پیش‌نیازها:
- Node.js 20+
- Java 17
- Android SDK

### مراحل:

1. نصب وابستگی‌ها:
```bash
npm install
```

2. کپی Three.js به پوشه www:
```bash
cp node_modules/three/build/three.module.js www/three.module.js
```

3. تغییر مسیر CDN در www/index.html:
```bash
sed -i 's|https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js|./three.module.js|g' www/index.html
```

4. اضافه کردن پلتفرم Android:
```bash
npx cap add android
```

5. کپی آیکون اپلیکیشن:
```bash
mkdir -p android/app/src/main/res/mipmap-{mdpi,hdpi,xhdpi,xxhdpi,xxxhdpi}
for density in mdpi hdpi xhdpi xxhdpi xxxhdpi; do
  cp brand/icon_only.png android/app/src/main/res/mipmap-$density/ic_launcher.png
  cp brand/icon_only.png android/app/src/main/res/mipmap-$density/ic_launcher_round.png
done
```

6. ساخت APK:
```bash
cd android
chmod +x gradlew
./gradlew assembleDebug
```

7. فایل APK در مسیر زیر قرار دارد:
```
android/app/build/outputs/apk/debug/app-debug.apk
```

## تغییرات انجام شده در این نسخه

✅ **متن ورژن اصلاح شد:**
- از راست به چپ منتقل شد
- کادر مشکی حذف شد
- فقط "v9.7" نمایش داده می‌شود

✅ **پنجره قوانین اصلاح شد:**
- دیگر از ابتدا نمایش داده نمی‌شود
- فقط در اولین بار که بازی باز می‌شود نمایش داده می‌شود

✅ **صفحات Arena و Leagues:**
- قابلیت بستن با تپ روی فضای خالی از قبل وجود داشت

✅ **Workflow اصلاح شد:**
- مسیر فایل‌ها به www/ تغییر یافت
- Three.js به درستی کپی می‌شود
- آیکون اپلیکیشن نصب می‌شود

## نکات مهم

- هر بار که می‌خواهید build کنید، باید مراحل بالا را از نو انجام دهید
- پوشه `android/` باید هر بار حذف و دوباره ساخته شود: `rm -rf android`
- Splash screen images در `brand/` قرار دارند و به صورت خودکار در build لود می‌شوند
