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
 10:{name:"Raketa",kind:"entity",entity:"rocket"}
};

const EXTRA_BLOCK_NAMES=[
 "Marmar","Granit","Diorit","Toshloq yo‘l","Granit sayqal",
 "Temir blok","Oltin blok","Olmos blok","Zumrad blok","Redstone blok",
 "Lazurit blok","Nefrit blok","Marmar g‘isht","Tosh g‘isht",
 "Qizil g‘isht","G‘isht devor","Obsidian","Kriyobsidian",
 "Kara g‘isht","Qumtosh","Kesilgan qumtosh","Ko‘rishimli qumtosh",
 "Qizil qumtosh","Kesilgan qizil qumtosh","Prizmarin","To‘q prizmarin",
 "Neftli tosh","Mangal tosh","Qora tosh","Qora tosh g‘isht",
 "Bazalt","Qirrali bazalt","Tuff","Kalsit","Oq marmar",
 "Yaltir tosh","Kupr tosh","Qattiq loy","Terrakotta","Oq terrakotta",
 "Kulrang terrakotta","Qora terrakotta","Qizil terrakotta","Sariq terrakotta",
 "Zangori terrakotta","Ko‘k terrakotta","Yashil terrakotta","Binafsha terrakotta",
 "Ipak o‘rta","Jungli yog‘och","Akasiya yog‘och","Kayin yog‘och",
 "Olmaxon yog‘och","Mangrov yog‘och","Karamto‘q yog‘och",
 "Jungli taxtasi","Akasiya taxtasi","Kayin taxtasi","Olmaxon taxtasi",
 "Mangrov taxtasi","Karamto‘q taxtasi","Mushak taxtasi",
 "Jungli yaprog‘i","Akasiya yaprog‘i","Kayin yaprog‘i","Olmaxon yaprog‘i",
 "Mangrov yaprog‘i","Karamto‘q yaprog‘i","Azaliya yaprog‘i",
 "Simsiz qum","Simsiz gul","Kaktus","Bambuk","Guruch","Kovul",
 "Liana","Nihol","Gulli nihol","O‘tli to‘siq","Gulchalar",
 "Ko‘k gul","Qizil gul","Sariq gul","Binafsha gul","Oq gul",
 "Pion","Gulchalar to‘dasi","Qizil zambak","Oq zambak",
 "Sariq poya","Poya","Mushroom","Qizil mushroom","Burug‘li to‘la",
 "Zangori mushroom","Kruzhka","Uyquz","Soya",
 "Qizil gilam","Ko‘k gilam","Yashil gilam","Sariq gilam","Oq gilam",
 "Binafsha gilam","To‘q gilam","Kulrang gilam","Qora gilam",
 "Shisha","Oq shisha","Kulrang shisha","Qizil shisha","Sariq shisha",
 "Yashil shisha","Ko‘k shisha","Binafsha shisha","Qora shisha",
 "Quvur","Shisha quvur","Chiroq","Lampochka","Redstone lampochka",
 "Vazan","Qandillar","Zanjir","Chiroqchalar",
 "Temir panjara","Temir eshik","Temir mayda eshik","To‘siq","Devorg‘a",
 "Daraxt eshik","Jungli eshik","Akasiya eshik","Kayin eshik",
 "Olmaxon eshik","Mangrov eshik","Karamto‘q eshik",
 "Tosh to‘siq","Tosh to‘siq zinapoya","Tosh zinapoya","Zinapoya",
 "Granit zinapoya","Diorit zinapoya","Andezit zinapoya",
 "Tosh g‘isht zinapoya","Tosh g‘isht devor","Qizil g‘isht zinapoya",
 "Qumtaş zinapoya","Qizil qumtaş zinapoya","Prizmarin zinapoya",
 "Qora tosh zinapoya","Bazalt zinapoya","Tuff zinapoya",
 "Plita","Tosh plita","Granit plita","Diorit plita","Andezit plita",
 "Tosh g‘isht plita","Qizil g‘isht plita","Qumtaş plita",
 "Prizmarin plita","Qora tosh plita","Bazalt plita","Tuff plita",
 "Yog‘och plita","Jungli plita","Akasiya plita","Kayin plita",
 "Olmaxon plita","Mangrov plita","Karamto‘q plita",
 "Daraxt tutqich","Yog‘och tutqich","Selli bosma","Oyni sensor",
 "Redstone sim","Redstone comparator","Redstone repeater","Ehtiyot tugma",
 "Toshnal","Ston kutxi","Juk kutxi","Spirt poyezd","Temir yo‘lak",
 "Quloq oldi","O‘qish stoli","Temir tormoz","Temir ish stoli",
 "Furnace","Yo‘g‘och furnace","Kolba","Kustlar","Zlatali zanjir",
 "Honey blok","Honeycomb blok","Slime blok","Mumi blok",
 "Suyuq loy","Magma blok","Tosh kristal","Amethyst blok",
 "Amethyst zirk","Sitrin","Vitrin","Lamp blok",
 "Baklava","Korrend","Composter","Bell","Lantern","Loy kandil",
 "Sotish stendi","Maktab doskasi","Kamerali barg","Ko‘l",
 "Shama","Shamchalar","Skulk sensor","Skulk","Sculk tomir",
 "Sculk qal’a","Sculk hujayra","Mud","Mud g‘isht",
 "Mangal plita","Qoramol o‘rmoni","Pechka","Ustak",
 "Daraxt uval","Qurbon toshi","End stone","End g‘isht",
 "Purpur blok","Purpur ustun","Qora chig‘anoq","End portal",
 "Chorus meva","Chorus o‘simligi","Plazma","Neyder g‘isht",
 "Neyder g‘isht g‘isht","Sulot","Neyder rudasi","Qizil neyder",
 "Sariq neyder","Neyder chuqur","Nether star"
];

EXTRA_BLOCK_NAMES.forEach((name,index)=>{
 BLOCKS[11+index]={name};
});

const SPECIAL_BLOCK_START=Math.max(...Object.keys(BLOCKS).map(Number))+1;
[
 "Qizil yotoq","Ko‘k yotoq","Yashil yotoq","Oq yotoq",
 "Daraxt eshigi","Temir eshigi","Oq deraza","Ko‘k deraza",
 "Zangori deraza","Tosh eshigi"
].forEach((name,index)=>{
 BLOCKS[SPECIAL_BLOCK_START+index]={name,category:"block",special:"structure"};
});

const LAVA=Math.max(...Object.keys(BLOCKS).map(Number))+1;
BLOCKS[LAVA]={name:"Lava",category:"block",fluid:"lava"};

const GAME_ITEMS={
 bucket:{name:"Bo‘sh chelak",category:"tool",icon:"🪣"},
 water_bucket:{name:"Suvli chelak",category:"tool",icon:"🪣"},
 lava_bucket:{name:"Lavali chelak",category:"tool",icon:"🪣"},
 wooden_pickaxe:{name:"Yog‘och qazish bolg‘asi",category:"tool",icon:"⛏"},
 stone_pickaxe:{name:"Tosh qazish bolg‘asi",category:"tool",icon:"⛏"},
 iron_pickaxe:{name:"Temir qazish bolg‘asi",category:"tool",icon:"⛏"},
 diamond_pickaxe:{name:"Olmos qazish bolg‘asi",category:"tool",icon:"⛏"},
 netherite_pickaxe:{name:"Neyderit qazish bolg‘asi",category:"tool",icon:"⛏"},
 wooden_axe:{name:"Yog‘och bolta",category:"tool",icon:"🪓"},
 stone_axe:{name:"Tosh bolta",category:"tool",icon:"🪓"},
 iron_axe:{name:"Temir bolta",category:"tool",icon:"🪓"},
 diamond_axe:{name:"Olmos bolta",category:"tool",icon:"🪓"},
 netherite_axe:{name:"Neyderit bolta",category:"tool",icon:"🪓"},
 wooden_shovel:{name:"Yog‘och belkurak",category:"tool",icon:"◆"},
 iron_shovel:{name:"Temir belkurak",category:"tool",icon:"◆"},
 diamond_shovel:{name:"Olmos belkurak",category:"tool",icon:"◆"},
 hoe:{name:"Chandiqchoy",category:"tool",icon:"〽"},
 shears:{name:"Qaychi",category:"tool",icon:"✂"},
 flint_steel:{name:"Chaqmoq",category:"tool",icon:"🔥"},
 compass:{name:"Kompas",category:"tool",icon:"◉"},
 map:{name:"Xarita",category:"tool",icon:"▧"},
 clock:{name:"Soat",category:"tool",icon:"◷"},
 spyglass:{name:"Ko‘rish trubasi",category:"tool",icon:"⌕"},
 bundle:{name:"Sumka",category:"tool",icon:"▰"},
 fishing_rod:{name:"Qarmoq",category:"tool",icon:"⌁"},
 brush:{name:"Cho‘tkacha",category:"tool",icon:"⟐"},
 sword_wood:{name:"Yog‘och qilich",category:"weapon",icon:"⚔"},
 sword_stone:{name:"Tosh qilich",category:"weapon",icon:"⚔"},
 sword_iron:{name:"Temir qilich",category:"weapon",icon:"⚔"},
 sword_diamond:{name:"Olmos qilich",category:"weapon",icon:"⚔"},
 sword_netherite:{name:"Neyderit qilich",category:"weapon",icon:"⚔"},
 bow:{name:"Kamon",category:"weapon",icon:"➰"},
 crossbow:{name:"Arbalet",category:"weapon",icon:"⌁"},
 trident:{name:"Uch qirg‘ich",category:"weapon",icon:"♆"},
 shield:{name:"Qalqon",category:"weapon",icon:"⬡"},
 arrow:{name:"O‘q",category:"weapon",icon:"➶"},
 minecart:{name:"Temir yo‘lkali arava",category:"transport",icon:"▱"},
 minecart_chest:{name:"Sandikli arava",category:"transport",icon:"▣"},
 minecart_tnt:{name:"TNT aravasi",category:"transport",icon:"▧"},
 boat:{name:"Qayiq",category:"transport",icon:"◒"},
 sled:{name:"Chana",category:"transport",icon:"≋"},
 firework:{name:"Sal yondiruvchi raketa",category:"effect",icon:"✦"},
 torch_effect:{name:"Chiroq effekti",category:"effect",icon:"●"},
 glow_effect:{name:"Yorug‘lik effekti",category:"effect",icon:"✹"},
 smoke_effect:{name:"Tutun effekti",category:"effect",icon:"≋"},
 explosion_effect:{name:"Portlash effekti",category:"effect",icon:"💥"},
 water_effect:{name:"Suv effekti",category:"effect",icon:"💧"},
 magic_effect:{name:"Sehr effekti",category:"effect",icon:"✧"},
 sound_block:{name:"Ovoz bloki",category:"effect",icon:"🔊"}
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
const IS_TOUCH_DEVICE=("ontouchstart" in window)||navigator.maxTouchPoints>0;
const LOW_POWER_DEVICE=(navigator.hardwareConcurrency||4)<=4 || (IS_TOUCH_DEVICE && Math.min(screen.width,screen.height)<=800);
const CHUNK_RADIUS=LOW_POWER_DEVICE?2:3;

// --- Uchish sozlamalari ---
const FLY_MAX_ALTITUDE=200;   // maksimal uchish balandligi (bulutlardan yuqori)
const FLY_UP_SPEED=9;         // L tugmasi — yuqoriga tezlik
const FLY_DOWN_SPEED=-9;      // K tugmasi — pastga tezlik
const FLY_H_SPEED=9;          // uchishda gorizontal tezlik
const FLY_H_SPEED_SPRINT=16;  // uchishda Shift bilan tezlik

// --- Bulut balandligi (osmonda yuqorida) ---
const CLOUD_HEIGHT_MIN=70;    // eng past bulut balandligi
const CLOUD_HEIGHT_MAX=95;    // eng yuqori bulut balandligi