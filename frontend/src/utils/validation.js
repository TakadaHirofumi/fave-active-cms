/** 作成・編集画面で共通使用する入力チェック */
export const STATUS_LABELS = { DRAFT: "下書き", PUBLISHED: "公開", ARCHIVED: "アーカイブ" };
export const TYPE_LABELS = { 1: "歌手", 2: "バンド", 3: "グループ" };
export const FANDOM_LABELS = { FAVORITE: "最推し", "WENT-LIVE": "ライブ参加経験あり", INTERESTED: "気になる" };
export const ACTIVITY_LABELS = { ACTIVE: "活動中", "ON-HIATUS": "活動休止", RETIREMENT: "引退・解散" };


const count = (value) => Array.from(String(value ?? "")).length;
const requiredText = (value, label, max) => {
  if (!String(value ?? "").trim()) return `${label}を入力してください。`;
  if (count(value) > max) return `${label}は${max}文字以内で入力してください。`;
  return "";
};
const optionalText = (value, label, max) => count(value) > max ? `${label}は${max}文字以内で入力してください。` : "";

export function validateSinger(data) {
  const errors = {
    name: requiredText(data.name, "名前", 50),
    type: [1, 2, 3].includes(Number(data.type)) ? "" : "種別を選択してください。",
    profile: "",
    level_fandom: Object.hasOwn(FANDOM_LABELS, data.level_fandom) ? "" : "推し度を選択してください。",
    favorite_rank: "",
    activity_status: Object.hasOwn(ACTIVITY_LABELS, data.activity_status) ? "" : "活動状況を選択してください。",
  };
  if (data.level_fandom === "FAVORITE") {
    if (data.favorite_rank === "" || data.favorite_rank == null) errors.favorite_rank = "推し度が「最推し」の場合は推し順位を入力してください。";
    else if (!/^\d+$/.test(String(data.favorite_rank)) || Number(data.favorite_rank) < 1 || Number(data.favorite_rank) > 99)
      errors.favorite_rank = "推し順位は99以下の整数で入力してください。";
  }
  return errors;
}

export function validateVenue(data) {
  const errors = {
    name: requiredText(data.name, "会場名", 50),
    address: requiredText(data.address, "住所", 100),
    nearest_station1: requiredText(data.nearest_station1, "最寄り駅1", 10),
    nearest_station2: optionalText(data.nearest_station2, "最寄り駅2", 10),
    capacity: "",
  };
  if (data.capacity === "" || data.capacity == null) errors.capacity = "収容人数を入力してください。";
  else if (!/^\d+$/.test(String(data.capacity)) || Number(data.capacity) > 999999)
    errors.capacity = "収容人数は999999以下の整数で入力してください。";
  return errors;
}
