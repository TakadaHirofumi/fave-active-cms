/**
 * 歌手・バンド・グループ管理一覧画面／会場管理一覧画面 共通
 */
import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { STATUS_LABELS, TYPE_LABELS, FANDOM_LABELS, ACTIVITY_LABELS } from "../utils/validation";
import "./ManagementList.css";


const CONFIG = {
  singer_band_group: {
    title: "歌手・バンド・グループ管理一覧",
    empty: "登録された歌手・バンド・グループはありません",
    item: "歌手・バンド・グループ",
    columns: [
      { key: "name", label: "名前", width: 260 },
      { key: "type", label: "種別", width: 110, format: (v) => TYPE_LABELS[v] ?? "-" },
      { key: "level_fandom", label: "推し度", width: 180, format: (v) => FANDOM_LABELS[v] ?? "-" },
      { key: "favorite_rank", label: "推し順位", width: 110, format: (v, row) => row.level_fandom === "FAVORITE" ? (v ?? "-") : "-" },
      { key: "activity_status", label: "活動状況", width: 140, format: (v) => ACTIVITY_LABELS[v] ?? "-" },
    ],
  },
  venue: {
    title: "会場管理一覧",
    empty: "登録された会場はありません",
    item: "会場",
    columns: [
      { key: "name", label: "会場名", width: 240 },
      { key: "address", label: "住所", width: 330 },
      { key: "nearest_station1", label: "最寄り駅1", width: 140 },
      { key: "nearest_station2", label: "最寄り駅2", width: 140 },
      { key: "capacity", label: "収容人数", width: 110, format: (v) => v == null ? "-" : Number(v).toLocaleString("ja-JP") },
    ],
  },
};

const fandomOrder = { FAVORITE: 0, "WENT-LIVE": 1, INTERESTED: 2 };

// 画面ごとの初期列幅を取得する
function getInitialWidths(kind) {
  const columns = [
    { key: "status", width: kind === "singer_band_group" ? 300 : 220 },
    ...CONFIG[kind].columns,
    { key: "actions", width: 165 },
  ];
  return Object.fromEntries(
    columns.map((col) => [col.key, col.width])
  );
}

// 画面ごとの表示順で一覧データをソートする
function sortItems(items, kind) {
  const sorted = [...items];

  // 会場は収容人数の降順でソート
  if (kind === "venue") {
    return sorted.sort(
      (a, b) => b.capacity - a.capacity
    );
  }

  // 歌手・バンド・グループは推し度、推し順位、名前の順でソート
  return sorted.sort((a, b) => {
    const level =
      (fandomOrder[a.level_fandom] ?? 99) -
      (fandomOrder[b.level_fandom] ?? 99);
    if (level) return level;

    const rank =
      (a.favorite_rank ?? 100) -
      (b.favorite_rank ?? 100);
    if (rank) return rank;

    return a.name.localeCompare(b.name, "ja-JP");
  });
}

export default function ManagementList({ kind }) {
  const config = CONFIG[kind];
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const columns = [
  {
    key: "status",
    label: "ステータス",
    width: kind === "singer_band_group" ? 300 : 220,
  },
  ...config.columns,
  { key: "actions", label: "操作", width: 165 },
];

  const [widths, setWidths] = useState(() =>
    getInitialWidths(kind)
 );

  const [resizing, setResizing] = useState(null);

  const otherKind =
    kind === "singer_band_group" ? "venue" : "singer_band_group";

  const otherLabel =
    kind === "singer_band_group"
      ? "会場管理一覧へ"
      : "歌手・バンド・グループ管理一覧へ";

  // 初回表示時と画面種別変更時にAPIを再取得。アンマウント時は通信中止
  useEffect(() => {
    const controller = new AbortController();
    const fetchItems = async () => {
      try {
        // 歌手・バンド・グループ一覧取得APIまたは会場一覧取得APIを呼び出す
        const response = await axios.get(
          `/api/${kind}`,
          {
            signal: controller.signal,
          }
        );
        // APIの形式を検証し、欠損データを「-」として隠さない
        if (!Array.isArray(response.data)) {
          throw new Error("一覧APIのレスポンスが配列ではありません。");
        }
        const invalidIndex = response.data.findIndex((item) =>
          !item ||
          typeof item !== "object" ||
          item.id == null ||
          typeof item.name !== "string" ||
          !item.name.trim() ||
          !Object.hasOwn(STATUS_LABELS, item.status) ||
          config.columns.some(
            (col) =>
              col.key !== "favorite_rank" &&
              col.key !== "nearest_station2" &&
              item[col.key] == null
          )
        );
        const ids = response.data.map((item) => String(item.id));
        if (
          invalidIndex !== -1 ||
          new Set(ids).size !== ids.length
        ) {
          console.error(
            "一覧APIのレスポンス形式を確認してください:",
            response.data
          );
          throw new Error(
            "一覧APIのデータに必須項目の欠損、またはIDの重複があるため、APIのレスポンスを確認してください。"
          );
        }
        setError("");
        setItems(sortItems(response.data, kind));
      } catch (err) {
        if (controller.signal.aborted) return;
        console.error(err);
        setItems([]);
        setError(
          err.message?.startsWith("一覧API")
            ? err.message
            : `${config.item}一覧の取得に失敗しました。`
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchItems();

    return () => controller.abort();
  }, [kind, config.item, config.columns]);

  // 元CMSと同じポインタ操作による列幅変更
  useEffect(() => {
    if (!resizing) return;
    const oldCursor = document.body.style.cursor;
    const oldSelect = document.body.style.userSelect;

    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";

    const move = (event) =>
      setWidths((prev) => ({
        ...prev,
        [resizing.key]: Math.max(
          100,
          resizing.width + event.clientX - resizing.x
        ),
      }));

    const stop = () => setResizing(null);

    document.addEventListener("pointermove", move);
    document.addEventListener("pointerup", stop);
    document.addEventListener("pointercancel", stop);

    return () => {
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerup", stop);
      document.removeEventListener("pointercancel", stop);
      document.body.style.cursor = oldCursor;
      document.body.style.userSelect = oldSelect;
    };
  }, [resizing]);

  // PATCHステータス変更。成功時はAPI応答で更新し、失敗時は元の値に戻す
  const changeStatus = async (item, status) => {
    setError("");
    setBusyId(item.id);
    setItems((prev) =>
      prev.map((x) =>
        x.id === item.id ? { ...x, status } : x
      )
    );
    try {
      // 歌手・バンド・グループステータス変更APIまたは会場ステータス変更APIを呼び出す
      const response = await axios.patch(
        `/api/${kind}/${item.id}/status`,
        {
          status
        }
      );
      setItems((prev) =>
        prev.map((x) =>
          x.id === item.id ? response.data : x
        )
      );
    } catch (err) {
      console.error(err);
      setItems((prev) =>
        prev.map((x) =>
          x.id === item.id ? item : x
        )
      );
      setError("ステータスの変更に失敗しました。");
    } finally {
      setBusyId(null);
    }
  };

  // 確認ダイアログで了承された場合だけDELETE
  const deleteItem = async (item) => {
    if (!window.confirm(`${item.name}を削除しますか？`)) {
      return;
    }

    setError("");
    setBusyId(item.id);

    try {
      // 歌手・バンド・グループ削除APIまたは会場削除APIを呼び出す
      await axios.delete(
        `/api/${kind}/${item.id}`
      );
      setItems((prev) =>
        prev.filter((x) => x.id !== item.id)
      );
    } catch (err) {
      console.error(err);
      setError(`${config.item}の削除に失敗しました。`);
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <main className="management-list">
        読み込み中...
      </main>
    );
  }

  return (
    <main className="management-list">
      <div className="management-header">
        <div>
          <h1>{config.title}</h1>
        </div>
        <div className="management-header-actions">
          <button
            className="switch-button"
            type="button"
            onClick={() => navigate(`/${otherKind}`)}
          >
            {otherLabel}
          </button>
          <button
            className="create-button"
            type="button"
            onClick={() => navigate(`/${kind}/new`)}
          >
            新規作成
          </button>
        </div>
      </div>
      {error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}
      {items.length === 0 ? (
        <p className="empty-message">
          {config.empty}
        </p>
      ) : (
        <div className="management-table-wrapper">
          <table
            className="management-table"
            style={{
              minWidth: Object.values(widths).reduce(
                (a, b) => a + b,
                0
              ),
            }}
          >
            <colgroup>
              {columns.map((col) => (
                <col
                  key={col.key}
                  style={{ width: widths[col.key] }}
                />
              ))}
            </colgroup>
            <thead>
              <tr>
                {columns.map((col) => (
                  <th key={col.key} scope="col">
                    {col.label}
                    <span
                      className="column-resizer"
                      onPointerDown={(e) => {
                        if (e.button !== 0) return;
                        e.preventDefault();
                        setResizing({
                          key: col.key,
                          x: e.clientX,
                          width: widths[col.key],
                        });
                      }}
                    />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr
                  key={item.id}
                  className={
                    item.status === "ARCHIVED"
                      ? "archived-row"
                      : ""
                  }
                >
                  <td>
                    <div className="status-area">
                      <span
                        className={`status-badge status-${String(
                          item.status
                        ).toLowerCase()}`}
                      >
                        {STATUS_LABELS[item.status] ?? item.status}
                      </span>
                      <select
                        className="status-select"
                        value={item.status}
                        disabled={busyId === item.id}
                        aria-label={`${item.name}のステータス`}
                        onChange={(e) =>
                          changeStatus(item, e.target.value)
                        }
                      >
                        {Object.entries(STATUS_LABELS).map(
                          ([value, label]) => (
                            <option
                              key={value}
                              value={value}
                            >
                              {label}
                            </option>
                          )
                        )}
                      </select>
                    </div>
                    {item.status === "ARCHIVED" && (
                      <span className="archived-label">
                        アーカイブ済み
                      </span>
                    )}
                  </td>
                  {config.columns.map((col) => (
                    <td
                      key={col.key}
                      className={
                        col.key === "name"
                          ? "item-name"
                          : ""
                      }
                    >
                      {col.format
                        ? col.format(item[col.key], item)
                        : (item[col.key] ?? "-")}
                    </td>
                  ))}
                  <td>
                    <div className="action-buttons">
                      <button
                        type="button"
                        className="edit-button"
                        disabled={busyId === item.id}
                        onClick={() =>
                          navigate(`/${kind}/${item.id}/edit`)
                        }
                      >
                        編集
                      </button>
                      <button
                        type="button"
                        className="delete-button"
                        disabled={busyId === item.id}
                        onClick={() => deleteItem(item)}
                      >
                        削除
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
