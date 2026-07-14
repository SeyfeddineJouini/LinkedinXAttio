package models

import "time"

type AttioConnection struct {
	ID uint `gorm:"primaryKey"`

 
	InstallID   string `gorm:"uniqueIndex;not null"`
	WorkspaceID string

	AccessToken    string `gorm:"not null"`
	RefreshToken   string
	TokenExpiresAt time.Time

	CreatedAt time.Time
	UpdatedAt time.Time
}
