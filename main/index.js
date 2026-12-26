import { createTosuWsSocket } from "../_shared/core/websocket.js"
import { initialiseOsuApi, getOsuApi } from "../_shared/core/apis.js"

initialiseOsuApi()

// Player Details 
const playerNameLeftEl = document.getElementById("player-name-left")
const playerSeedLeftEl = document.getElementById("player-seed-left")
const avatarLeftEl = document.getElementById("avatar-left")
const countryRankingLeftNumberEl = document.getElementById("country-ranking-left-number")
const playerNameRightEl = document.getElementById("player-name-right")
const playerSeedRightEl = document.getElementById("player-seed-right")
const avatarRightEl = document.getElementById("avatar-right")
const countryRankingRightNumberEl = document.getElementById("country-ranking-right-number")
let playerLeftId, playerRightId

async function setPlayerDetails(playerId, clientPlayerId, playerNameEl, clientPlayerName, playerSeedEl, avatarEl,  countryRankingNumberEl) {
    if (playerId !== clientPlayerId) {
        playerId = clientPlayerId

        if (playerId !== 0) {
            playerNameEl.textContent = clientPlayerName
            playerSeedEl.textContent = `Seed ${getSeed(playerId)}`
            avatarEl.style.backgroundImage = `url("https://a.ppy.sh/${playerId}")`

            const playerApiResponse = await fetch(`https://osu.ppy.sh/api/get_user?k=${getOsuApi()}&u=${playerId}`)
            const playerApiResponseJson = await playerApiResponse.json()
            countryRankingNumberEl.textContent = playerApiResponseJson[0].pp_country_rank
        }
    }
    return playerId
}

const socket = createTosuWsSocket()
socket.onmessage = async event => {
    const data = JSON.parse(event.data)
    console.log(data)

    const clients = data.tourney.clients
    const client0User = clients[0].user
    const client0UserId = client0User.id
    const client1User = clients[1].user
    const client1UserId = client1User.id
    setPlayerDetails(playerLeftId, client0UserId, playerNameLeftEl, client0User.name, playerSeedLeftEl, avatarLeftEl, countryRankingLeftNumberEl)
    setPlayerDetails(playerRightId, client1UserId, playerNameRightEl, client1User.name, playerSeedRightEl, avatarRightEl, countryRankingRightNumberEl)
}

function getSeed() {
    return 20;
}