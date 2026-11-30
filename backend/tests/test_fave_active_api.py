# 推し活用CMSアプリ フェーズ1のテストコード
import uuid

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from database import SessionLocal
from main import app
from models import SingerBandGroup, Venue


# テスト用APIクライアント
@pytest.fixture
def client():
    with TestClient(app) as test_client:
        yield test_client


# 両テーブルに共通するテストをそれぞれ実行する
@pytest.fixture(params=["singer_band_group", "venue"])
def resource(request):
    return request.param


MODELS = {"singer_band_group": SingerBandGroup, "venue": Venue}


# 正常なリクエストデータを作成する
def make_payload(resource):
    name = f"pytest-{uuid.uuid4().hex}"
    if resource == "singer_band_group":
        return {"name": name, "type": 1, "profile": "テスト本文",
                "level_fandom": "FAVORITE", "favorite_rank": 1,
                "activity_status": "ACTIVE"}
    return {"name": name, "address": "テスト住所", "nearest_station1": "テスト駅",
            "nearest_station2": None, "capacity": 1000}


# DBから対象データを取得する
def get_db_item(resource, item_id):
    with SessionLocal() as db:
        return db.get(MODELS[resource], item_id)


# DBの全IDを取得する（不正登録の検出用）
def get_ids(resource):
    with SessionLocal() as db:
        return set(db.scalars(select(MODELS[resource].id)).all())


# DBの全カラムの値を取得する（不正更新の検出用）
def snapshot(resource, item_id):
    item = get_db_item(resource, item_id)
    assert item is not None
    return {col.key: getattr(item, col.key) for col in item.__table__.columns}


# 一覧取得APIを毎回呼び出し、IDをキーとした辞書を返す
def get_list(client, resource):
    response = client.get(f"/api/{resource}")
    assert response.status_code == 200, response.text
    rows = response.json()
    assert isinstance(rows, list)
    result = {row["id"]: row for row in rows}
    assert len(result) == len(rows)
    return result


# テスト用データの作成と終了後の削除
@pytest.fixture
def make_item(client):
    created = []

    def create(resource, payload=None):
        payload = make_payload(resource) if payload is None else payload
        response = client.post(f"/api/{resource}", json=payload)
        assert response.status_code == 201, response.text
        item_id = response.json()["id"]
        created.append((resource, item_id))
        return item_id

    yield create

    with SessionLocal() as db:
        for resource, item_id in created:
            item = db.get(MODELS[resource], item_id)
            if item is not None:
                db.delete(item)
        db.commit()


# 必須項目（推し順位はFAVORITEの場合に必須）
REQUIRED = [
    ("singer_band_group", "name"),
    ("singer_band_group", "type"),
    ("singer_band_group", "level_fandom"),
    ("singer_band_group", "favorite_rank"),
    ("singer_band_group", "activity_status"),
    ("venue", "name"),
    ("venue", "address"),
    ("venue", "nearest_station1"),
    ("venue", "capacity"),
]


# テストケース1：必須項目を空文字にして新規作成する。
# 期待値：422エラーになり、DBと一覧に新規データが追加されないこと。
@pytest.mark.parametrize("resource,field", REQUIRED)
def test_empty_required_create(client, resource, field):
    before = get_ids(resource)
    before_list = get_list(client, resource)
    payload = make_payload(resource)
    payload[field] = ""
    response = client.post(f"/api/{resource}", json=payload)
    assert response.status_code == 422, response.text
    assert get_ids(resource) == before
    assert get_list(client, resource) == before_list


# テストケース2：既存データの必須項目を空文字にして編集する。
# 期待値：422エラーになり、DBと一覧の元データが維持されること。
@pytest.mark.parametrize("resource,field", REQUIRED)
def test_empty_required_update(client, make_item, resource, field):
    payload = make_payload(resource)
    item_id = make_item(resource, payload)
    before = snapshot(resource, item_id)
    before_list = get_list(client, resource)[item_id]
    payload["name"] += "-edit"
    payload[field] = ""
    response = client.put(f"/api/{resource}/{item_id}", json=payload)
    assert response.status_code == 422, response.text
    assert snapshot(resource, item_id) == before
    assert get_list(client, resource)[item_id] == before_list


# テストケース3：正常なデータを新規作成する。
# 期待値：201が返り、DBと一覧に全入力項目が反映され、初期状態がDRAFTとなること。
def test_create_reflected_in_list(client, make_item, resource):
    payload = make_payload(resource)
    item_id = make_item(resource, payload)
    item = get_db_item(resource, item_id)
    row = get_list(client, resource)[item_id]
    for key, value in payload.items():
        assert getattr(item, key) == value
        assert row[key] == value
    assert item.status.value == row["status"] == "DRAFT"
    assert item.published_at is None and row["published_at"] is None


# テストケース4：正常なデータを編集する。
# 期待値：200が返り、DBと一覧に変更後の値が反映されること。
def test_update_reflected_in_list(client, make_item, resource):
    payload = make_payload(resource)
    item_id = make_item(resource, payload)
    payload["name"] += "-edit"
    if resource == "venue":
        payload["capacity"] = 2000
    else:
        payload["favorite_rank"] = 2
    response = client.put(f"/api/{resource}/{item_id}", json=payload)
    assert response.status_code == 200, response.text
    item = get_db_item(resource, item_id)
    row = get_list(client, resource)[item_id]
    for key, value in payload.items():
        assert getattr(item, key) == value
        assert response.json()[key] == row[key] == value
    assert item.status.value == row["status"] == "DRAFT"
    assert item.published_at is None and row["published_at"] is None


# ステータス変更後のAPI・DB・一覧を共通で確認する
def assert_status(client, resource, item_id, status):
    response = client.patch(f"/api/{resource}/{item_id}/status", json={"status": status})
    assert response.status_code == 200, response.text
    item = get_db_item(resource, item_id)
    row = get_list(client, resource)[item_id]
    assert response.json()["status"] == item.status.value == row["status"] == status
    assert response.json()["published_at"] == row["published_at"]
    if status == "PUBLISHED":
        assert item.published_at is not None
        assert row["published_at"] is not None
        from datetime import datetime
        assert datetime.fromisoformat(row["published_at"]) == item.published_at
    else:
        assert item.published_at is None and row["published_at"] is None


# テストケース5：DRAFT→PUBLISHED→DRAFTに変更する。
# 期待値：公開日時が設定後に解除され、各変更がDBと一覧に反映されること。
def test_publish_then_draft(client, make_item, resource):
    item_id = make_item(resource)
    assert_status(client, resource, item_id, "PUBLISHED")
    assert_status(client, resource, item_id, "DRAFT")


# テストケース6：DRAFT→PUBLISHED→ARCHIVEDに変更する。
# 期待値：公開日時が設定後に解除され、各変更がDBと一覧に反映されること。
def test_publish_then_archived(client, make_item, resource):
    item_id = make_item(resource)
    assert_status(client, resource, item_id, "PUBLISHED")
    assert_status(client, resource, item_id, "ARCHIVED")


# テストケース7：対象データを削除する。
# 期待値：204が返り、DBと一覧から消え、ID指定取得が404となること。
def test_delete_removes_database_row(client, make_item, resource):
    item_id = make_item(resource)
    assert get_db_item(resource, item_id) is not None
    assert item_id in get_list(client, resource)
    response = client.delete(f"/api/{resource}/{item_id}")
    assert response.status_code == 204, response.text
    assert get_db_item(resource, item_id) is None
    assert item_id not in get_list(client, resource)
    assert client.get(f"/api/{resource}/{item_id}").status_code == 404


# テストケース8：推し度がFAVORITEの状態で推し順位をNULLにして保存する。
# 期待値：作成・編集とも422となり、DBの内容が変更されないこと。
@pytest.mark.parametrize("method", ["POST", "PUT"])
def test_favorite_rank_required(client, make_item, method):
    resource = "singer_band_group"
    payload = make_payload(resource)
    item_id = make_item(resource, payload) if method == "PUT" else None
    before = get_list(client, resource)
    ids = get_ids(resource)
    original = snapshot(resource, item_id) if item_id is not None else None
    payload["favorite_rank"] = None
    url = f"/api/{resource}" + (f"/{item_id}" if item_id is not None else "")
    response = client.request(method, url, json=payload)
    assert response.status_code == 422, response.text
    assert get_ids(resource) == ids
    assert get_list(client, resource) == before
    if item_id is not None:
        assert snapshot(resource, item_id) == original
