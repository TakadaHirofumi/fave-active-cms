# APIの受付と制御
from fastapi import Depends, FastAPI, HTTPException, status
from sqlalchemy.orm import Session
from database import get_db
from schemas import (
    SingerBandGroupCreate, SingerBandGroupUpdate, SingerBandGroupResponse,
    VenueCreate, VenueUpdate, VenueResponse, StatusUpdate,
)
import crud


# FastAPIインスタンスの作成
app = FastAPI(title='推し活CMS API', description='歌手・バンド・グループおよび会場管理用REST API')

# 指定IDが存在しない場合の共通404処理
def require_item(item, label: str):
    if item is None:
        raise HTTPException(status_code=404, detail=f'{label}が見つかりません')
    return item

# 歌手・バンド・グループ一覧取得
@app.get('/api/singer_band_group', response_model=list[SingerBandGroupResponse])
def get_singer_band_groups(db: Session = Depends(get_db)):
    return crud.get_singer_band_groups(db)

# 歌手・バンド・グループID指定取得
@app.get('/api/singer_band_group/{item_id}', response_model=SingerBandGroupResponse)
def get_singer_band_group(item_id: int, db: Session = Depends(get_db)):
    return require_item(crud.get_singer_band_group_by_id(db, item_id), '歌手・バンド・グループ')

# 歌手・バンド・グループ新規作成
@app.post('/api/singer_band_group', response_model=SingerBandGroupResponse, status_code=status.HTTP_201_CREATED)
def create_singer_band_group(request: SingerBandGroupCreate, db: Session = Depends(get_db)):
    return crud.create_singer_band_group(db, request)

# 歌手・バンド・グループ編集
@app.put('/api/singer_band_group/{item_id}', response_model=SingerBandGroupResponse)
def update_singer_band_group(item_id: int, request: SingerBandGroupUpdate, db: Session = Depends(get_db)):
    item = require_item(crud.get_singer_band_group_by_id(db, item_id), '歌手・バンド・グループ')
    return crud.update_singer_band_group(db, item, request)

# 歌手・バンド・グループのステータス変更
@app.patch('/api/singer_band_group/{item_id}/status', response_model=SingerBandGroupResponse)
def update_singer_band_group_status(item_id: int, request: StatusUpdate, db: Session = Depends(get_db)):
    item = require_item(crud.get_singer_band_group_by_id(db, item_id), '歌手・バンド・グループ')
    return crud.update_status(db, item, request.status)

# 歌手・バンド・グループ削除
@app.delete('/api/singer_band_group/{item_id}', status_code=status.HTTP_204_NO_CONTENT)
def delete_singer_band_group(item_id: int, db: Session = Depends(get_db)):
    item = require_item(crud.get_singer_band_group_by_id(db, item_id), '歌手・バンド・グループ')
    crud.delete_item(db, item)

# 会場一覧取得
@app.get('/api/venue', response_model=list[VenueResponse])
def get_venues(db: Session = Depends(get_db)):
    return crud.get_venues(db)

# 会場ID指定取得
@app.get('/api/venue/{item_id}', response_model=VenueResponse)
def get_venue(item_id: int, db: Session = Depends(get_db)):
    return require_item(crud.get_venue_by_id(db, item_id), '会場')

# 会場新規作成
@app.post('/api/venue', response_model=VenueResponse, status_code=status.HTTP_201_CREATED)
def create_venue(request: VenueCreate, db: Session = Depends(get_db)):
    return crud.create_venue(db, request)

# 会場編集
@app.put('/api/venue/{item_id}', response_model=VenueResponse)
def update_venue(item_id: int, request: VenueUpdate, db: Session = Depends(get_db)):
    item = require_item(crud.get_venue_by_id(db, item_id), '会場')
    return crud.update_venue(db, item, request)

# 会場ステータス変更
@app.patch('/api/venue/{item_id}/status', response_model=VenueResponse)
def update_venue_status(item_id: int, request: StatusUpdate, db: Session = Depends(get_db)):
    item = require_item(crud.get_venue_by_id(db, item_id), '会場')
    return crud.update_status(db, item, request.status)

# 会場削除
@app.delete('/api/venue/{item_id}', status_code=status.HTTP_204_NO_CONTENT)
def delete_venue(item_id: int, db: Session = Depends(get_db)):
    item = require_item(crud.get_venue_by_id(db, item_id), '会場')
    crud.delete_item(db, item)
