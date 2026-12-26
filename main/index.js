import { initialiseOsuApi, getOsuApi } from "../_shared/core/apis.js"
import { constants } from "../_shared/core/constants.js"
import { createTosuWsSocket } from "../_shared/core/websocket.js"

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

// Score Details
const scoreDifferenceBarLeftEl = document.getElementById("score-difference-bar-left")
const scoreDifferenceBarRightEl = document.getElementById("score-difference-bar-right")
const scoreDifferenceNumberLeftEl = document.getElementById("score-difference-number-left")
const scoreDifferenceNumberRightEl = document.getElementById("score-difference-number-right")
let currentScoreLeft, currentScoreRight

// Now playing Details
let currentMappoolMap

// CountUp animations
const countUpOptions = { useEasing: true, useGrouping: true, separator: ",", decimal: ".", suffix: "", prefix: "+" }
const animations = {
    scoreDifferenceNumberLeft: new CountUp(scoreDifferenceNumberLeftEl, 0, 0, 0, 0.2, countUpOptions),
    scoreDifferenceNumberRight: new CountUp(scoreDifferenceNumberRightEl, 0, 0, 0, 0.2, countUpOptions)
}

/**
 * Set player details
 * @param {number} playerId - old player id
 * @param {number} clientPlayerId - new player id
 * @param {element} playerNameEl - player name element
 * @param {string} clientPlayerName - new player name
 * @param {element} playerSeedEl - player seed element
 * @param {element} avatarEl - player avatar element
 * @param {element} countryRankingNumberEl - country ranking number element
 * @returns {number} - new playerId
 */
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

/**
 * Get the final score for the play
 * @param {object} clientPlay - data.tourney.clients[x].play
 * @returns {number} score
 */
function updateScore(clientPlay) {
    let score = clientPlay.score
    if (clientPlay.mods.name.includes("HD") && currentMappoolMap && currentMappoolMap.mod !== "HD") {
        score /= constants.HD_MULTIPLIER
    }
    return score
}

/**
 * Update score bar
 * @param {number} left - left score
 * @param {number} right - right score
 */
function updateScoreDifferenceBar(left, right) {
    const differencePercent = Math.min(Math.abs(left - right) / constants.SCORE_BAR_MAX_DIFFERENCE, 1)
    const barWidth = Math.pow(differencePercent, constants.SCORE_BAR_EXPONENT) * constants.SCORE_BAR_MAX_WIDTH

    const leftLeads = left > right
    const rightLeads = right > left

    scoreDifferenceBarLeftEl.style.width = `${leftLeads ? barWidth : 0}px`
    scoreDifferenceBarRightEl.style.width = `${rightLeads ? barWidth : 0}px`
}

/**
 * Update score bar
 * @param {number} left - left score
 * @param {number} right - right score
 */
function updateScoreDifferenceNumber(left, right) {
    const scoreDifferenceNumber = Math.abs(left - right)
    const leftLeads = left > right
    const rightLeads = right > left

    scoreDifferenceNumberLeftEl.style.display = `${leftLeads ? "block": "none"}`
    scoreDifferenceNumberRightEl.style.display = `${rightLeads ? "block": "none"}`

    animations.scoreDifferenceNumberLeft.update(scoreDifferenceNumber)
    animations.scoreDifferenceNumberRight.update(scoreDifferenceNumber)
}

const socket = createTosuWsSocket()
socket.onmessage = async event => {
    const data = JSON.parse(event.data)
    console.log(data)

    // Client information
    const clients = data.tourney.clients
    const client0User = clients[0].user
    const client0UserId = client0User.id
    const client1User = clients[1].user
    const client1UserId = client1User.id
    playerLeftId = setPlayerDetails(playerLeftId, client0UserId, playerNameLeftEl, client0User.name, playerSeedLeftEl, avatarLeftEl, countryRankingLeftNumberEl)
    playerRightId = setPlayerDetails(playerRightId, client1UserId, playerNameRightEl, client1User.name, playerSeedRightEl, avatarRightEl, countryRankingRightNumberEl)

    // Score bar
    const client0Play = clients[0].play
    const client1Play = clients[1].play
    currentScoreLeft = updateScore(client0Play)
    currentScoreRight = updateScore(client1Play)
    updateScoreDifferenceBar(currentScoreLeft, currentScoreRight)
    updateScoreDifferenceNumber(currentScoreLeft, currentScoreRight)

}

function getSeed() {
    return 20;
}