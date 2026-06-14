package database

import (
	"hublead-attio/models"
	"log"
	"os"

	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

var DB *gorm.DB

func Connect() {
	dsn := os.Getenv("DATABASE_URL")

	db, err := gorm.Open(postgres.Open(dsn), &gorm.Config{})
	if err != nil {
		log.Fatal("connexion failed ", err)
	}

	DB = db
	err = DB.AutoMigrate(&models.AttioConnection{})
	if err!=nil{
		log.Fatal("Migration failed!!",err)
	}
	log.Println("database connecred!")
}
