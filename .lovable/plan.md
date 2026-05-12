## Islomiy Darslar Eslatma Ilovasi

iOS uchun Capacitor asosida quriladigan ilova. Foydalanuvchi haftalik dars jadvalini va kunlik vazifalarni kiritadi — ilova darsdan 5 daqiqa avval va ertalab kunlik reja bo'yicha bildirishnoma yuboradi.

### Asosiy funksiyalar

**1. Bosh sahifa (Bugun)**
- Bugungi darslar ro'yxati vaqt tartibida
- Har dars kartasida: nomi, vaqti, qancha qolgani ("2 soat 15 daqiqa qoldi")
- Keyingi dars katta karta sifatida tepada
- Kunlik vazifalar checkbox ro'yxati pastda
- Ertalabki "kun rejasi" bildirishnomasi shu sahifadan ma'lumot oladi

**2. Dars jadvali sahifasi**
- Hafta kunlari bo'yicha tab (Dushanba–Yakshanba)
- Har kunga dars qo'shish: dars nomi, ustoz (ixtiyoriy), boshlanish vaqti, davomiyligi
- Dars takrorlanishi: "har hafta" yoki "faqat shu sana"
- Tahrirlash va o'chirish

**3. Kunlik vazifalar sahifasi**
- Doimiy kunlik vazifalar ro'yxati (masalan: Qur'on tilovati, zikr, hadis o'qish)
- Qo'shish/tahrirlash/o'chirish
- Har kuni yarim tunda checkboxlar tozalanadi
- Bajarilgan vazifalar foizi ko'rinadi

**4. Sozlamalar**
- Bildirishnoma vaqti (dars oldidan necha daqiqa — default 5)
- Ertalabki kun rejasi bildirishnoma vaqti (masalan 06:00)
- Til (o'zbek)
- Bildirishnoma ovozi yoqish/o'chirish

### Bildirishnomalar

- **Dars oldidan**: har dars boshlanishidan 5 daqiqa avval — "📚 [Dars nomi] 5 daqiqadan so'ng boshlanadi"
- **Ertalabki reja**: har kuni belgilangan vaqtda — "Bugungi darslaringiz: [ro'yxat]"
- **Kunlik vazifa eslatmasi**: ertalab vazifalar ro'yxati ham kun rejasi bildirishnomasi ichida bo'ladi
- Native iOS local notifications — internet kerak emas

### Dizayn

- Tinch zamonaviy uslub: yumshoq krem fon (#f5f0e8), oqish-yashil aksent (#7d9b76, #a8c0a0)
- Outfit (sarlavha) + Figtree (matn) shrift juftligi
- Yengil, havodor, ortiqcha bezaksiz — diqqatni darsga qaratuvchi
- Pastki tab navigatsiya: Bugun / Jadval / Vazifalar / Sozlamalar
- Yumaloq kartalar, yumshoq soyalar
- Islomiy ruh: minimal naqsh aksenti (sahifa sarlavhasi yonida nozik geometrik element)

### Ma'lumot saqlash

- Barcha ma'lumot telefonning o'zida saqlanadi (localStorage / Capacitor Preferences)
- Ro'yxatdan o'tish, login, internet talab qilinmaydi
- Ma'lumotlar boshqa qurilmaga ko'chmaydi (kelajak versiyada qo'shilishi mumkin)

### Texnik qism (ishlab chiquvchilar uchun)

- React + Vite + Tailwind + TypeScript (Lovable standart stack)
- Capacitor iOS qo'shiladi: `@capacitor/core`, `@capacitor/cli`, `@capacitor/ios`
- `@capacitor/local-notifications` — bildirishnomalarni rejalashtirish uchun
- `@capacitor/preferences` — ma'lumot saqlash
- Sandbox URL bilan hot-reload sozlanadi
- Backend yo'q — to'liq offline ilova
- iOS qurish uchun foydalanuvchiga GitHub'ga export, Mac + Xcode kerakligi tushuntiriladi

### Birinchi versiyaga kirmaydigan narsalar

- Jonli efir linklari (keyinchalik qo'shilishi mumkin)
- Cloud sinxronizatsiya
- Bir nechta foydalanuvchi profillari
- Namoz vaqtlari (alohida ilova mavzusi)

Tasdiqlasangiz, ilovani qurishni boshlayman.