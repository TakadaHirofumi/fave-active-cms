# 入力チェックとAPIデータ形式
from datetime import datetime
from pydantic import BaseModel, ConfigDict, field_validator, model_validator
from models import ActivityStatus, ContentStatus, FandomLevel


# 歌手・バンド・グループ作成・編集共通スキーマ
class SingerBandGroupBase(BaseModel):
    name: str
    type: int
    profile: str | None = None
    level_fandom: FandomLevel
    favorite_rank: int | None = None
    activity_status: ActivityStatus

    @field_validator('name')
    @classmethod
    def validate_name(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError('名前を入力してください。')
        if len(value) > 50:
            raise ValueError('名前は50文字以内で入力してください。')
        return value

    @field_validator('type')
    @classmethod
    def validate_type(cls, value: int) -> int:
        if value not in (1, 2, 3):
            raise ValueError('種別は1（歌手）、2（バンド）、3（グループ）から選択してください。')
        return value

    @model_validator(mode='after')
    def validate_favorite_rank(self):
        if self.level_fandom == FandomLevel.FAVORITE and self.favorite_rank is None:
            raise ValueError('推し度が「最推し」の場合は推し順位を入力してください。')
        if self.favorite_rank is not None and not (1 <= self.favorite_rank <= 99):
            raise ValueError('推し順位は99以下の整数で入力してください。')
        return self

class SingerBandGroupCreate(SingerBandGroupBase):
    pass

class SingerBandGroupUpdate(SingerBandGroupBase):
    pass

class SingerBandGroupResponse(SingerBandGroupBase):
    id: int
    status: ContentStatus
    published_at: datetime | None
    created_at: datetime
    updated_at: datetime
    model_config = ConfigDict(from_attributes=True)

# 会場作成・編集共通スキーマ
class VenueBase(BaseModel):
    name: str
    address: str
    nearest_station1: str
    nearest_station2: str | None = None
    capacity: int

    @field_validator('name', 'address', 'nearest_station1')
    @classmethod
    def validate_required_text(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError('必須項目を入力してください。')
        return value

    @field_validator('name')
    @classmethod
    def validate_name_length(cls, value: str) -> str:
        if len(value) > 50:
            raise ValueError('会場名は50文字以内で入力してください。')
        return value

    @field_validator('address')
    @classmethod
    def validate_address_length(cls, value: str) -> str:
        if len(value) > 100:
            raise ValueError('住所は100文字以内で入力してください。')
        return value

    @field_validator('nearest_station1', 'nearest_station2')
    @classmethod
    def validate_station_length(cls, value: str | None) -> str | None:
        if value is None:
            return None
        value = value.strip()
        if len(value) > 10:
            raise ValueError('最寄り駅は10文字以内で入力してください。')
        return value or None

    @field_validator('capacity')
    @classmethod
    def validate_capacity(cls, value: int) -> int:
        if not 0 <= value <= 999999:
            raise ValueError('収容人数は999999以下の整数で入力してください。')
        return value

class VenueCreate(VenueBase):
    pass

class VenueUpdate(VenueBase):
    pass

class VenueResponse(VenueBase):
    id: int
    status: ContentStatus
    published_at: datetime | None
    created_at: datetime
    updated_at: datetime
    model_config = ConfigDict(from_attributes=True)

# ステータス変更APIのリクエスト形式
class StatusUpdate(BaseModel):
    status: ContentStatus
