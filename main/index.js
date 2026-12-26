import { initialiseOsuApi, getOsuApi } from "../_shared/core/apis.js"
import { constants } from "../_shared/core/constants.js"
import { loadBeatmaps, findBeatmap } from "../_shared/core/data.js"
import { getModDetails, setLengthDisplay } from "../_shared/core/utils.js"
import { createTosuWsSocket } from "../_shared/core/websocket.js"

initialiseOsuApi()
const allBeatmaps = loadBeatmaps()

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
const nowPlayingContainerBackgroundEl = document.getElementById("now-playing-container-background")
const nowPlayingTitleEl = document.getElementById("now-playing-title")
const nowPlayingVersionEl = document.getElementById("now-playing-version")
const nowPlayingArtistEl = document.getElementById("now-playing-artist")
const nowPlayingMappedByEl = document.getElementById("now-playing-mapped-by")
let currentMappoolMap, currentId, currentChecksum
let updateStats = false
let currentTime = 0

// Now Playing Stats
const nowPlayingCsEl = document.getElementById("now-playing-cs")
const nowPlayingArEl = document.getElementById("now-playing-ar")
const nowPlayingOdEl = document.getElementById("now-playing-od")
const nowPlayingSrEl = document.getElementById("now-playing-sr")
const nowPlayingBpmEl = document.getElementById("now-playing-bpm")
const nowPlayingLenEl = document.getElementById("now-playing-len")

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
function setPlayerDetails(playerId, clientPlayerId, playerNameEl, clientPlayerName, playerSeedEl, avatarEl, countryRankingNumberEl) {
    if (!getOsuApi) return
    if (playerId === clientPlayerId) return playerId

    const hasPlayer = clientPlayerId !== 0
    playerNameEl.textContent = hasPlayer ? clientPlayerName : ""
    playerSeedEl.textContent = hasPlayer ? `Seed ${getSeed(clientPlayerId)}` : ""
    avatarEl.style.backgroundImage = hasPlayer ? `url("https://a.ppy.sh/${clientPlayerId}")` : ""
    countryRankingNumberEl.textContent = ""
    countryRankingNumberEl.dataset.playerId = clientPlayerId

    if (hasPlayer) {
        fetch(`https://osu.ppy.sh/api/get_user?k=${getOsuApi()}&u=${clientPlayerId}&type=id`)
            .then(response => response.json())
            .then(users => {
                // Ignore a late response for a player who has since been replaced
                if (countryRankingNumberEl.dataset.playerId !== String(clientPlayerId)) return
                countryRankingNumberEl.textContent = users[0]?.pp_country_rank ?? ""
            })
            .catch(console.error)
    }
    return clientPlayerId   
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

/**
 * Update now playing
 */
function updateNowPlaying(beatmap, directPath) {
    if ((currentId !== beatmap.id || currentChecksum !== beatmap.checksum) && allBeatmaps) {
        currentId = beatmap.id
        currentChecksum = beatmap.checksum
        updateStats = false

        const background = directPath?.beatmapBackground
        const url = `${window.location.origin}/Songs/${background}`
        nowPlayingContainerBackgroundEl.style.backgroundImage = `url("${encodeURI(url.replaceAll("\\", "/"))}")`

        nowPlayingTitleEl.textContent = beatmap.title
        nowPlayingVersionEl.textContent = beatmap.version
        nowPlayingArtistEl.textContent = beatmap.artist
        nowPlayingMappedByEl.textContent = `Mapped by ${beatmap.mapper}`

        currentMappoolMap = findBeatmap(currentId)
        if (!currentMappoolMap) {
            currentTime = Date.now()
            updateStats = true
            return
        }

        const stats = getModDetails(
            Number(currentMappoolMap.diff_size),
            Number(currentMappoolMap.diff_approach),
            Number(currentMappoolMap.diff_overall),
            Number(currentMappoolMap.diff_drain),
            Number(currentMappoolMap.bpm),
            Number(currentMappoolMap.total_length),
            currentMappoolMap.mod
        )

        renderStats({
            cs: stats.cs,
            ar: stats.ar,
            hp: stats.hp,
            od: stats.od,
            sr: Number(currentMappoolMap.difficultyrating),
            bpm: stats.bpm,
            len: stats.len,
        })
    }
}

/**
 * Writes beatmap stats to the stats panel
 * @param {{cs: number, ar: number, hp: number, od: number, sr: number, bpm: number, len: number}} stats
 * `len` is the map length in seconds
 */
function renderStats(stats) {
    nowPlayingCsEl.textContent = stats.cs.toFixed(1)
    nowPlayingArEl.textContent = stats.ar.toFixed(1)
    nowPlayingOdEl.textContent = stats.od.toFixed(1)
    console.log(stats.sr.toFixed(2))
    nowPlayingSrEl.textContent = stats.sr.toFixed(2)
    console.log(stats.bpm.toFixed(0))
    nowPlayingBpmEl.textContent = stats.bpm.toFixed(0)
    nowPlayingLenEl.textContent = setLengthDisplay(stats.len)
}

/**
 * For maps outside the mappool, renders tosu's stats once TOSU_STATS_DELAY has passed
 * Runs only once per beatmap change
 * @param {Object} beatmapData - data.beatmap
 */
function updateTosuStats(beatmapData) {
    if (!updateStats || Date.now() <= currentTime + constants.TOSU_STATS_DELAY) return
    updateStats = false

    const statsData = beatmapData.stats
    renderStats({
        cs: statsData.cs.converted,
        ar: statsData.ar.converted,
        hp: statsData.hp.converted,
        od: statsData.od.converted,
        sr: statsData.stars.total,
        bpm: statsData.bpm.common,
        len: Math.round((beatmapData.time.lastObject - beatmapData.time.firstObject) / 1000)
    })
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

    // Update now playing
    updateNowPlaying(data.beatmap, data.directPath)
    updateTosuStats(data.beatmap)
}

function getSeed() {
    return 20;
}