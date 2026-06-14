package models

import "time"

type AttioConnection struct {
    ID uint `gorm:"primaryKey"`

    ExtensionID string `gorm:"uniqueIndex;not null"`
    WorkspaceID string

    AccessToken string `gorm:"not null"`

    CreatedAt time.Time
    UpdatedAt time.Time
}