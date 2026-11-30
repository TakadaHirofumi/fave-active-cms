# 歌手・バンド・グループ、会場のCRUDをSQLAlchemyのSessionで実行
from datetime import datetime
from sqlalchemy import case, select
from sqlalchemy.orm import Session
from models import ContentStatus, FandomLevel, SingerBandGroup, Venue
from schemas import SingerBandGroupCreate, SingerBandGroupUpdate, VenueCreate, VenueUpdate


# 推し度、推しの順位、名前の順で一覧を取得
def get_singer_band_groups(db: Session):
    fandom_order = case(
        (SingerBandGroup.level_fandom == FandomLevel.FAVORITE, 1),
        (SingerBandGroup.level_fandom == FandomLevel.WENT_LIVE, 2),
        (SingerBandGroup.level_fandom == FandomLevel.INTERESTED, 3),
        else_=4,
    )
    return db.scalars(
        select(SingerBandGroup).order_by(
            fandom_order,
            SingerBandGroup.favorite_rank.is_(None).asc(),
            SingerBandGroup.favorite_rank.asc(),
            SingerBandGroup.name.asc(),
            SingerBandGroup.id.asc(),
        )
    ).all()

# 歌手・バンド・グループIDによる取得
def get_singer_band_group_by_id(db: Session, item_id: int):
    return db.get(SingerBandGroup, item_id)

# 歌手・バンド・グループ作成（初期ステータスは下書き）
def create_singer_band_group(db: Session, request: SingerBandGroupCreate):
    item = SingerBandGroup(
        **request.model_dump(), status=ContentStatus.DRAFT, published_at=None
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return item

# 歌手・バンド・グループ編集
def update_singer_band_group(db: Session, item: SingerBandGroup, request: SingerBandGroupUpdate):
    for key, value in request.model_dump().items():
        setattr(item, key, value)
    db.commit()
    db.refresh(item)
    return item

# 会場一覧（収容人数の降順）
def get_venues(db: Session):
    return db.scalars(
        select(Venue).order_by(Venue.capacity.desc(), Venue.id.asc())
    ).all()

# 会場IDによる取得
def get_venue_by_id(db: Session, item_id: int):
    return db.get(Venue, item_id)

# 会場作成（初期ステータスは下書き）
def create_venue(db: Session, request: VenueCreate):
    item = Venue(**request.model_dump(), status=ContentStatus.DRAFT, published_at=None)
    db.add(item)
    db.commit()
    db.refresh(item)
    return item

# 会場編集
def update_venue(db: Session, item: Venue, request: VenueUpdate):
    for key, value in request.model_dump().items():
        setattr(item, key, value)
    db.commit()
    db.refresh(item)
    return item

# 共通ステータス変更（公開への変更時に現在日時を設定）
def update_status(db: Session, item: SingerBandGroup | Venue, new_status: ContentStatus):
    item.status = new_status
    item.published_at = datetime.now() if new_status == ContentStatus.PUBLISHED else None
    db.commit()
    db.refresh(item)
    return item

# 共通削除処理
def delete_item(db: Session, item: SingerBandGroup | Venue):
    db.delete(item)
    db.commit()
