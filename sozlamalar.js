// ====================================
// SOZLAMALAR — barcha global konstantalar
// ====================================

// --- Blok turlari ---
const BLOCKS={
 1:{name:"O‘t"},
 2:{name:"Tuproq"},
 3:{name:"Tosh"},
 4:{name:"Qum"},
 5:{name:"Yog‘och"},
 6:{name:"Barg"},
 7:{name:"G‘isht"},
 8:{name:"Qor"},
 9:{name:"Suv"},
 10:{name:"Kosmik kema"}
};

// Suv blokining ID'si
const WATER=9;

// Dengiz sathi (blok balandligi)
const SEA_LEVEL=11;

// --- Fizika sozlamalari ---
const GRAVITY=28;       // tortishish tezligi
const JUMP_V=8.6;       // sakrash tezligi (~1.3 blok)
const MAX_FALL=30;      // eng katta tushish tezligi

// --- Dunyo o'lchamlari ---
const W=16;             // chunk kengligi (X)
const H=48;             // dunyo balandligi (Y)
const D=16;             // chunk chuqurligi (Z)

// Chunk ko'rish radiusi (nechta chunk atrofda yuklanadi)
const CHUNK_RADIUS=4;

// --- Uchish sozlamalari ---
const FLY_MAX_ALTITUDE=200;   // maksimal uchish balandligi (bulutlardan yuqori)
const FLY_UP_SPEED=9;         // L tugmasi — yuqoriga tezlik
const FLY_DOWN_SPEED=-9;      // K tugmasi — pastga tezlik
const FLY_H_SPEED=9;          // uchishda gorizontal tezlik
const FLY_H_SPEED_SPRINT=16;  // uchishda Shift bilan tezlik

// --- Bulut balandligi (osmonda yuqorida) ---
const CLOUD_HEIGHT_MIN=70;    // eng past bulut balandligi
const CLOUD_HEIGHT_MAX=95;    // eng yuqori bulut balandligi