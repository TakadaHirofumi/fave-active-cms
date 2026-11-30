/**
 * URLと表示画面を紐付けるルート定義
 */
import { BrowserRouter, Routes, Route, Link, Navigate } from "react-router-dom";
import ManagementList from "./components/ManagementList";
import ManagementForm from "./components/ManagementForm";
import "./App.css";


// TOP画面（/）を含む各URLを画面へ割り当て
function Home() {
  return <main className="home">
    <h1>推し活用CMSアプリ</h1>
    <p>推しまたは興味がある歌手・バンド・グループ一覧と行ったことがあるライブ会場一覧を管理する。</p>
    <div className="home-cards">
      <Link className="home-card" to="/singer_band_group"><strong>歌手・バンド・グループ管理一覧</strong><span>推し度・順位・活動状況を管理</span></Link>
      <Link className="home-card" to="/venue"><strong>会場管理一覧</strong><span>住所・最寄り駅・収容人数を管理</span></Link>
    </div>
  </main>;
}
export default function App() {
  return <BrowserRouter><Routes>
    {/* TOP画面 */}
    <Route path="/" element={<Home />} />
    {/* 歌手・バンド・グループ管理一覧画面 */}
    <Route path="/singer_band_group" element={<ManagementList key="singer_band_group" kind="singer_band_group" />} />
    {/* 歌手・バンド・グループ作成画面 */}
    <Route path="/singer_band_group/new" element={<ManagementForm kind="singer_band_group" />} />
    {/* 歌手・バンド・グループ編集画面 */}
    <Route path="/singer_band_group/:id/edit" element={<ManagementForm kind="singer_band_group" />} />
    {/* 会場管理一覧画面 */}
    <Route path="/venue" element={<ManagementList key="venue" kind="venue" />} />
    {/* 会場作成画面 */}
    <Route path="/venue/new" element={<ManagementForm kind="venue" />} />
    {/* 会場編集画面 */}
    <Route path="/venue/:id/edit" element={<ManagementForm kind="venue" />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes></BrowserRouter>;
}
