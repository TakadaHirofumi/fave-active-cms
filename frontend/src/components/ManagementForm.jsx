/** 
 * 歌手・バンド・グループ作成画面／会場作成画面 共通
 */
import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate, useParams } from "react-router-dom";
import { validateSinger, validateVenue, TYPE_LABELS, FANDOM_LABELS, ACTIVITY_LABELS } from "../utils/validation";
import "./ManagementForm.css";


const initialSinger = {
  name: "",
  type: "1",
  profile: "",
  level_fandom: "INTERESTED",
  favorite_rank: "",
  activity_status: "ACTIVE"
};
const initialVenue = { name: "",
  address: "",
  nearest_station1: "",
  nearest_station2: "",
  capacity: ""
};

export default function ManagementForm({ kind }) {
  // 作成・編集対象のIDをURLパラメータから取得
  const { id } = useParams();
  // 作成・編集画面の判定
  const isEdit = Boolean(id);
  // 作成・編集対象が歌手・バンド・グループまたは会場
  const isSinger = kind === "singer_band_group";
  // 作成・編集対象の名称
  const itemName = isSinger ? "歌手・バンド・グループ" : "会場";
  // 入力フォームの状態
  const [form, setForm] = useState(() => ({ ...(isSinger ? initialSinger : initialVenue) }));
  // 既存データ読み込み中
  const [loading, setLoading] = useState(isEdit);
  // 保存中フラグ
  const [saving, setSaving] = useState(false);
  // 入力チェック用
  const [errors, setErrors] = useState({});
  // APIエラー表示用
  const [apiError, setApiError] = useState("");
  // 各画面への遷移
  const navigate = useNavigate();
  const back = () => navigate(`/${kind}`);

  // 編集時のみGETで既存データを取得
  useEffect(() => {
    if (!isEdit) return;
    const controller = new AbortController();
    const fetchItem = async () => {
      try {
        // 歌手・バンド・グループ取得APIまたは会場取得APIを呼び出す
        const response = await axios.get(
          `/api/${kind}/${id}`,
          {
            signal: controller.signal
          }
        );
        const data = response.data;
        setForm(isSinger ? {
          name: data.name ?? "", type: String(data.type ?? 1), profile: data.profile ?? "",
          level_fandom: data.level_fandom ?? "INTERESTED", favorite_rank: data.favorite_rank == null ? "" : String(data.favorite_rank),
          activity_status: data.activity_status ?? "ACTIVE",
        } : {
          name: data.name ?? "", address: data.address ?? "", nearest_station1: data.nearest_station1 ?? "",
          nearest_station2: data.nearest_station2 ?? "", capacity: data.capacity == null ? "" : String(data.capacity),
        });
      } catch (err) {
        if (controller.signal.aborted) return;
        console.error(err);
        setApiError(`${itemName}の取得に失敗しました。`);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    fetchItem();
    return () => controller.abort();
  }, [id, isEdit, isSinger, itemName, kind]);

  const change = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value, ...(key === "level_fandom" && value !== "FAVORITE" ? { favorite_rank: "" } : {}) }));
    setErrors((prev) => ({ ...prev, [key]: "" }));
  };

  // 保存前の共通チェック → POST/PUT → 一覧に戻る
  const submit = async (event) => {
    event.preventDefault();
    if (saving) return;
    setApiError("");
    const validation = isSinger ? validateSinger(form) : validateVenue(form);
    setErrors(validation);
    if (Object.values(validation).some(Boolean)) return;
    const data = isSinger ? {
      name: form.name.trim(), type: Number(form.type), profile: form.profile || null,
      level_fandom: form.level_fandom,
      favorite_rank: form.level_fandom === "FAVORITE" ? Number(form.favorite_rank) : null,
      activity_status: form.activity_status,
    } : {
      name: form.name.trim(), address: form.address.trim(), nearest_station1: form.nearest_station1.trim(),
      nearest_station2: form.nearest_station2.trim() || null, capacity: Number(form.capacity),
    };
    setSaving(true);
    try {
      // 歌手・バンド・グループ編集APIまたは会場編集APIを呼び出す
      if (isEdit) await axios.put(
        `/api/${kind}/${id}`,
        data
      );
      // 歌手・バンド・グループ作成APIまたは会場作成APIを呼び出す
      else await axios.post(
        `/api/${kind}`,
        data
      );
      back();
    } catch (err) {
      console.error(err);
      const detail = err.response?.data?.detail;
      setApiError(typeof detail === "string" ? detail : `${itemName}の保存に失敗しました。`);
    } finally {
      setSaving(false);
    }
  };

  // 入力項目共通。エラーは元CMSと同様に見出しの直下にまとめて表示
  const field = (key, label, options = {}) => (
    <div className="form-group" key={key}>
      <label htmlFor={key}>{label}{options.required && <span className="required">必須</span>}</label>
      {options.choices ? (
        <select id={key} value={form[key]} onChange={(e) => change(key, e.target.value)} disabled={saving} aria-invalid={Boolean(errors[key])}>
          {Object.entries(options.choices).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
        </select>
      ) : options.multiline ? (
        <textarea id={key} value={form[key]} onChange={(e) => change(key, e.target.value)} disabled={saving} rows={7} />
      ) : (
        <input id={key} type={options.number ? "number" : "text"} min={options.min} max={options.max}
          step={options.number ? 1 : undefined} value={form[key]} onChange={(e) => change(key, e.target.value)}
          disabled={saving || options.disabled} aria-required={Boolean(options.required)} aria-invalid={Boolean(errors[key])} />
      )}
    </div>
  );

  if (loading) return <main className="management-form-container">読み込み中...</main>;
  return (
    <main className="management-form-container">
      <h1>{itemName}{isEdit ? "編集" : "作成"}</h1>
      {Object.entries(errors).filter(([, message]) => message).map(([key, message]) => (
        <div key={key} className="validation-message" role="alert">{message}</div>
      ))}
      {apiError && <div className="error-message" role="alert">{apiError}</div>}
      <form className="management-form" onSubmit={submit} noValidate>
        {isSinger ? <>
          {field("name", "名前", { required: true })}
          {field("type", "種別", { required: true, choices: TYPE_LABELS })}
          {field("profile", "プロフィール", { multiline: true })}
          {field("level_fandom", "推し度", { required: true, choices: FANDOM_LABELS })}
          {form.level_fandom === "FAVORITE" && field("favorite_rank", "推し順位", { required: true, number: true, min: 1, max: 99 })}
          {field("activity_status", "活動状況", { required: true, choices: ACTIVITY_LABELS })}
        </> : <>
          {field("name", "会場名", { required: true })}
          {field("address", "住所", { required: true })}
          {field("nearest_station1", "最寄り駅1", { required: true })}
          {field("nearest_station2", "最寄り駅2")}
          {field("capacity", "収容人数", { required: true, number: true, min: 0, max: 999999 })}
        </>}
        <div className="form-actions">
          <button className="save-button" type="submit" disabled={saving}>{saving ? "保存中..." : "保存"}</button>
          <button className="cancel-button" type="button" onClick={back} disabled={saving}>キャンセル</button>
        </div>
      </form>
    </main>
  );
}
