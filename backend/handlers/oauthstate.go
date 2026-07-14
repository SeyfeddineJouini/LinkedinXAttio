package handlers

import (
	"crypto/rand"
	"encoding/hex"
	"sync"
	"time"
)
 
var (
	oauthStates   = map[string]oauthStateEntry{}
	oauthStatesMu sync.Mutex
)

type oauthStateEntry struct {
	installID string 
	extID     string
	expiresAt time.Time
}

func createOAuthState(installID, extID string) (string, error) {
	buf := make([]byte, 32)
	if _, err := rand.Read(buf); err != nil {
		return "", err
	}
	state := hex.EncodeToString(buf)

	oauthStatesMu.Lock()
	defer oauthStatesMu.Unlock()

	for k, v := range oauthStates {
		if time.Now().After(v.expiresAt) {
			delete(oauthStates, k)
		}
	}

	oauthStates[state] = oauthStateEntry{
		installID: installID,
		extID:     extID,
		expiresAt: time.Now().Add(10 * time.Minute),
	}

	return state, nil
}

 
func consumeOAuthState(state string) (installID string, extID string, ok bool) {
	oauthStatesMu.Lock()
	defer oauthStatesMu.Unlock()

	entry, found := oauthStates[state]
	delete(oauthStates, state)

	if !found || time.Now().After(entry.expiresAt) {
		return "", "", false
	}

	return entry.installID, entry.extID, true
}
