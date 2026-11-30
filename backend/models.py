# DBテーブル定義
from datetime import datetime
from enum import Enum
from sqlalchemy import BigInteger, DateTime, Enum as SQLEnum, Integer, SmallInteger, String, Text, text
from sqlalchemy.orm import Mapped, mapped_column
from database import Base


# ステータス定義
class ContentStatus(str, Enum):
    DRAFT = 'DRAFT'
    PUBLISHED = 'PUBLISHED'
    ARCHIVED = 'ARCHIVED'

# 推し度定義（ハイフンを含む値はPythonの識別子にできないため別名を使用）
class FandomLevel(str, Enum):
    FAVORITE = 'FAVORITE'
    WENT_LIVE = 'WENT-LIVE'
    INTERESTED = 'INTERESTED'

# 活動状況定義
class ActivityStatus(str, Enum):
    ACTIVE = 'ACTIVE'
    ON_HIATUS = 'ON-HIATUS'
    RETIREMENT = 'RETIREMENT'

# Pythonのメンバー名ではなくDB上の文字列値を保存する
def enum_values(enum_class):
    return [item.value for item in enum_class]

# 歌手・バンド・グループテーブル
class SingerBandGroup(Base):
    __tablename__ = 'singer_band_group'

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(50), nullable=False)
    type: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    profile: Mapped[str | None] = mapped_column(Text, nullable=True)
    level_fandom: Mapped[FandomLevel] = mapped_column(
        SQLEnum(FandomLevel, values_callable=enum_values), nullable=False
    )
    favorite_rank: Mapped[int | None] = mapped_column(SmallInteger, nullable=True)
    activity_status: Mapped[ActivityStatus] = mapped_column(
        SQLEnum(ActivityStatus, values_callable=enum_values), nullable=False
    )
    status: Mapped[ContentStatus] = mapped_column(
        SQLEnum(ContentStatus, values_callable=enum_values),
        nullable=False, default=ContentStatus.DRAFT
    )
    published_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=text('CURRENT_TIMESTAMP')
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=text('CURRENT_TIMESTAMP'),
        server_onupdate=text('CURRENT_TIMESTAMP')
    )

# 会場テーブル
class Venue(Base):
    __tablename__ = 'venue'

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(50), nullable=False)
    address: Mapped[str] = mapped_column(String(100), nullable=False)
    nearest_station1: Mapped[str] = mapped_column(String(10), nullable=False)
    nearest_station2: Mapped[str | None] = mapped_column(String(10), nullable=True)
    capacity: Mapped[int] = mapped_column(Integer, nullable=False)
    status: Mapped[ContentStatus] = mapped_column(
        SQLEnum(ContentStatus, values_callable=enum_values),
        nullable=False, default=ContentStatus.DRAFT
    )
    published_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=text('CURRENT_TIMESTAMP')
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=text('CURRENT_TIMESTAMP'),
        server_onupdate=text('CURRENT_TIMESTAMP')
    )
