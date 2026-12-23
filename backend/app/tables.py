from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    MetaData,
    Table,
    Text,
)

metadata = MetaData()

organizations = Table(
    "organizations",
    metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("name", Text, nullable=False),
    Column("website", Text),
    Column("industry", Text),
    Column("notes", Text),
    Column("created_at", DateTime, nullable=False),
    Column("updated_at", DateTime, nullable=False),
)

contacts = Table(
    "contacts",
    metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("name", Text, nullable=False),
    Column("email", Text),
    Column("phone", Text),
    Column("job_title", Text),
    Column("organization_id", Integer, ForeignKey("organizations.id", ondelete="SET NULL")),
    Column(
        "status",
        Text,
        CheckConstraint("status IN ('lead','qualified','customer')", name="ck_contact_status"),
        nullable=False,
    ),
    Column("created_at", DateTime, nullable=False),
    Column("updated_at", DateTime, nullable=False),
)

Index("ix_contacts_organization_id", contacts.c.organization_id)

deals = Table(
    "deals",
    metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("name", Text, nullable=False),
    Column("organization_id", Integer, ForeignKey("organizations.id", ondelete="SET NULL")),
    Column("contact_id", Integer, ForeignKey("contacts.id", ondelete="SET NULL")),
    Column(
        "stage",
        Text,
        CheckConstraint(
            "stage IN ('new','qualified','proposal','negotiation','won','lost')",
            name="ck_deal_stage",
        ),
        nullable=False,
    ),
    Column("value", Float, CheckConstraint("value >= 0", name="ck_deal_value"), nullable=False),
    Column(
        "probability",
        Integer,
        CheckConstraint("probability >= 0 AND probability <= 100", name="ck_deal_probability"),
        nullable=False,
    ),
    Column("probability_overridden", Boolean, nullable=False, default=False),
    Column("expected_close_date", Date),
    Column("pipeline_position", Float),
    Column("created_at", DateTime, nullable=False),
    Column("updated_at", DateTime, nullable=False),
)

Index("ix_deals_organization_id", deals.c.organization_id)
Index("ix_deals_contact_id", deals.c.contact_id)
Index("ix_deals_expected_close_date", deals.c.expected_close_date)

contact_activities = Table(
    "contact_activities",
    metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("contact_id", Integer, ForeignKey("contacts.id", ondelete="CASCADE"), nullable=False),
    Column(
        "type",
        Text,
        CheckConstraint("type IN ('note','call','email')", name="ck_contact_activity_type"),
        nullable=False,
    ),
    Column("description", Text),
    Column("occurred_at", DateTime, nullable=False),
    Column("follow_up_date", Date),
    Column("follow_up_done", Boolean, nullable=False, default=False),
    Column("created_at", DateTime, nullable=False),
    Column("updated_at", DateTime, nullable=False),
)

Index("ix_contact_activities_contact_id", contact_activities.c.contact_id)
Index("ix_contact_activities_follow_up_date", contact_activities.c.follow_up_date)

deal_activities = Table(
    "deal_activities",
    metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("deal_id", Integer, ForeignKey("deals.id", ondelete="CASCADE"), nullable=False),
    Column(
        "type",
        Text,
        CheckConstraint("type IN ('note','call','email')", name="ck_deal_activity_type"),
        nullable=False,
    ),
    Column("description", Text),
    Column("occurred_at", DateTime, nullable=False),
    Column("follow_up_date", Date),
    Column("follow_up_done", Boolean, nullable=False, default=False),
    Column("created_at", DateTime, nullable=False),
    Column("updated_at", DateTime, nullable=False),
)

Index("ix_deal_activities_deal_id", deal_activities.c.deal_id)
Index("ix_deal_activities_follow_up_date", deal_activities.c.follow_up_date)

stage_changes = Table(
    "stage_changes",
    metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("deal_id", Integer, ForeignKey("deals.id", ondelete="CASCADE"), nullable=False),
    Column("from_stage", Text, nullable=False),
    Column("to_stage", Text, nullable=False),
    Column("changed_at", DateTime, nullable=False),
)

Index("ix_stage_changes_deal_id", stage_changes.c.deal_id)
