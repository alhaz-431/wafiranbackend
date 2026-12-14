-- CreateTable
CREATE TABLE "StoreSetting" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "storeName" TEXT NOT NULL DEFAULT 'Wafi Ran',
    "logoUrl" TEXT NOT NULL DEFAULT '',
    "bannerTitle" TEXT NOT NULL DEFAULT 'নতুন কালেকশন এখন স্টোরে',
    "bannerSubtitle" TEXT NOT NULL DEFAULT 'সেরা মানের পণ্য, দ্রুত ডেলিভারি ও সহজ ক্যাশ অন ডেলিভারি',
    "bannerImage" TEXT NOT NULL DEFAULT '',
    "marqueeText" TEXT NOT NULL DEFAULT 'সারাদেশে দ্রুত ডেলিভারি • সহজ ক্যাশ অন ডেলিভারি • Wafi Ran',
    "footerAbout" TEXT NOT NULL DEFAULT 'Wafi Ran-এ পাচ্ছেন মানসম্মত পণ্য, বিশ্বস্ত সেবা এবং দ্রুত হোম ডেলিভারি সুবিধা।',
    "footerPhone" TEXT NOT NULL DEFAULT '017XXXXXXXX',
    "footerEmail" TEXT NOT NULL DEFAULT 'support@wafiran.com',
    "footerAddress" TEXT NOT NULL DEFAULT 'ঢাকা, বাংলাদেশ',
    "footerCopyright" TEXT NOT NULL DEFAULT '© Wafi Ran. সর্বস্বত্ব সংরক্ষিত।',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StoreSetting_pkey" PRIMARY KEY ("id")
);
