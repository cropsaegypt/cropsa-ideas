# أفكار كروبسا — موقع تشيك ليست

موقع ستاتيك بسيط (HTML/CSS/JS بدون أي مكتبات أو بناء) فيه أفكار التسويق لكل منصة، مرتبة زمنيًا أسبوع بأسبوع، وكل فكرة بكارت فيه النص الكامل من ملفات الخطة، وتشيك ليست بتحفظ اختيارات فادي على جهازه.

## الملفات

- `index.html` — الصفحة الوحيدة (3 تابات: فيسبوك / لينكدإن / إنستجرام).
- `app.js` — المنطق: العرض، الفلاتر، الحفظ في localStorage، التصدير.
- `data.js` — كل الأفكار (فيسبوك 192، لينكدإن 107، إنستجرام 134) بنصوصها من ملفات الخطة.
- `styles.css` — التنسيق (موبايل أولًا، RTL).

مفيش أي سيرفر ولا قاعدة بيانات ولا تتبع. كل حاجة بتشتغل في المتصفح.

## التشغيل محليًا

افتح `index.html` بالمتصفح مباشرة، أو:

```bash
python3 -m http.server 8080
# ثم http://localhost:8080
```

## النشر (مجاني بالكامل)

أي هوست ستاتيك مجاني بيشتغل من غير تعديل: GitHub Pages، أو Cloudflare Pages.

### GitHub Pages (تحت org كروبسا)

```bash
# 1) ريبو جديد تحت cropsaegypt
gh repo create cropsaegypt/cropsa-ideas --public --source=. --push

# 2) تفعيل Pages من الفرع main (مجلد root)
gh api -X POST repos/cropsaegypt/cropsa-ideas/pages \
  -f 'source[branch]=main' -f 'source[path]=/'

# اللينك: https://cropsaegypt.github.io/cropsa-ideas/
```

### Cloudflare Pages

```bash
npx wrangler pages project create cropsa-ideas --production-branch main
npx wrangler pages deploy . --project-name cropsa-ideas
```

## نقطة الرجوع

- كل نشر من الريبو: التاج `v1.0` هو النسخة اللي فادي استلمها. أي تعديل بعد كده يبقى كوميت جديد، والرجوع بـ`git checkout v1.0`.
- في Cloudflare Pages: كل نشر بياخد deployment ID، والرجوع من لوحة Pages → Deployments → Rollback.
- مفيش أي بيانات مستخدم على السيرفر، فمفيش حاجة تتفقد عند الرجوع غير الملفات.

## الاختيارات بتتحفظ فين

`localStorage` بمفتاح `cropsa-ideas-v1` على جهاز فادي ومتصفحه. لو غيّر الجهاز أو مسح بيانات المتصفح، الاختيارات بتتمسح — عشان كده فيه «تصدير البيانات» (JSON) و«تصدير PDF».

## التصدير

- **تصدير PDF**: يفتح صفحة طباعة فيها الأفكار المعلّمة بس، ومنها «حفظ كـPDF».
- **تصدير البيانات**: ملف JSON فيه كل فكرة معلّمة بالرقم والعنوان والنوع والتوقيت والشكل والسلسلة والملاحظة.

## تحديث الأفكار

`data.js` مولّد من ملفات الخطة الأربعة. لو الخطة اتغيرت، أعِد توليده بـ`gen_site.py` في مشروع العمل، ومتعدّلش `data.js` بإيدك.
