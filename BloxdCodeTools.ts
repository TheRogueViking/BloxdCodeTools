import type { ChatTags, NameTagInfo, CustomTextStyling } from "@bloxd"
import { setInterval, clearInterval, IntervalId } from "@plugins/helpers"

// Written by TheRogueViking, 2026

// Custom error for BloxdCodeTools
// Easier for coders to identify source of error.
class BloxdCodeError extends Error { 
    constructor(message: string) {
        super(`from BloxdCodeTools: ${message}`)
    }
}

// Initialise ranks
const previousLobbyRanks = api.getLobbyDbValue("ranks")
const previousPlayerRanks = api.getLobbyDbValue("playerRegistry")

// Warn about pre-existing dbvalues
if (previousLobbyRanks) { 
    api.log({str:`Warning:\nThe following lobby rank data was found upon code reload:\n ${previousLobbyRanks}\nYou may choose to override them using BloxdCodeTools.deleteLobbyRanks`,style:{color:"red"}})
} else {
    api.setLobbyDbValue("ranks",'{}')
}
if (previousPlayerRanks) {
    api.log({str:`Warning:\nThe following players had previous ranks stored:\n ${previousPlayerRanks}\nYou may choose to override them using BloxdCodeTools.deletePlayerRanks`,style:{color:"red"}})
} else{
    api.setLobbyDbValue("playerRegistry",'[]') // Player registry stores the ids of players that have player-specific ranks since we need to manually loop through each playerDbValue by hand
}

// Initialise caches

// Chat caches
declare global {
    var lobbyRankCache: Record<string, ChatTags>; // Caches ranks tied solely to lobby
    var playerRankCache: Record<string, ChatTags>; // Caches ranks tied solely to a specific player
    var cacheSyncId: IntervalId; // The id of the setInterval used to periodically refresh the caches based on the database values
}

/** Syncs internal lobby cache to database */
export function syncLobbyCache() {
    globalThis.lobbyRankCache = JSON.parse(api.getLobbyDbValue("ranks") as string)
}
/** Syncs internal player cache to database */
export function syncPlayerCache() {
    const playerRegistry = JSON.parse(api.getLobbyDbValue("playerRegistry") as string)
    globalThis.playerRankCache = {}
    for (const id of playerRegistry) {
        globalThis.playerRankCache[id] = JSON.parse(api.getPlayerDbValue(id,"rank") as string)
    }
}

/** Syncs internal caches to database */
export function syncInternalCaches() {
    syncLobbyCache()
    syncPlayerCache()
}

syncInternalCaches()

globalThis.cacheSyncId = setInterval(syncInternalCaches,120000) // Syncs internal cache periodically


// Applies the rank (albeit might cause some overhead)
// The lobby rank holds superiority to the player rank
onPlayerChat = (playerId) => {
    return [...(lobbyRankCache[playerId]??[]),...(playerRankCache[playerId]??[]) // 
    ]
}


// Main BloxdCodeTools class
export default class BloxdCodeTools {
    static readonly #floatingTextProperties= // Properties of mesh used for floating text
    { width: 0.0001, height: 0.0001, depth: 0.0001, diffuseColor: [0,0,0]}
    static readonly #defaultSyncInterval = 120000 // Default interval that the caches are synced at
    static readonly #noTextSpecified = {content:[{str:"No text specified",style:{color:"red"}}]}

    /** 
    * Available format types and their respective native bloxd style conversions. 
    * (Use this for the custom formatting engine)
    * Use them as normally as you would with traditional StyledText objects (e.g o:0.5 for 0.5 opacity)
    */
    static readonly availableFormatTypes = {
        "c":"color",
        "fw":"fontWeight",
        "fsi":"fontSize",
        "fst":"fontStyle",
        "o":"opacity"
    } as const

    /** Version number */
    static readonly version = "0.1.0-alpha" as const 
    /** Get version */
    static getVersion = () => this.version
    /** List the methods available in BloxdCodeTools */
    static listAvailableMethods() {
        return Object.getOwnPropertyNames(this).filter(method => 
            method !== "constructor" && 
            method !== "length" &&
            method !== "name" &&
            method !== "prototype" && 
            typeof (this as any)[method] === "function"
        )
    }

    // Conversion utility functions
    /** Converts object to string */
    static convertObjToStr = (obj: object) => JSON.stringify(obj)
    /** Converts string to object */
    static convertStrToObj = (str: string) => JSON.parse(str)
    /** Clears records like {} */
    static clearRecord = (r: Record<any,any>) => Object.keys(r).forEach(key=> delete r[key])

    // Number functions
    /** 
     * Clamps a number within a certain range 
     * @example BloxdCodeTools.clamp(12,35,56) => 35
     */
    static clamp(value: number,min: number, max: number) {
        if (min > max) throw new BloxdCodeError("min cannot exceed max")
        return value < min ? min : (value > max ? max : value) // I know it is basically unreadable but it is for efficiency
    }
    /** Adds the numbers in a list together */
    static sum = (a: number[]) => a.reduce((sum,e) => sum + e,0)
    /** 
     * Calculates euclidean distance between two points 
     * @param {number[]} a - a coordinate in 3d space
     * @param {number[]} b - a second coordinate in 3d space
     * @returns {number} The Euclidean distance between the two coordinates
    */
    static getDistance = (a: number[], b: number[]) => Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])

    // String utility functions
    /**
     * Checks if there are only alphabets in the string. 
     * This also supports unicode characters 
     * from other languages other than English.
    */
    static isAlpha = (str: string) => str.trim() !== "" && /^\p{L}+$/u.test(str)
    /**  
     * Checks if the string is a number.
     * Numbers include integers and decimals.
     */
    static isNumber = (str: string) => str.trim() !== "" && /^-?\d+(\.\d+)?$/.test(str)
    /** Checks if the string is an integer.*/
    static isInteger = (str: string) => str.trim() !== "" && /^-?\d+$/.test(str)
    /** 
     * Checks if the string contains letters and/or digits
     * This does not include decimals or negative numbers.
    */
    static isAlNum = (str: string) =>  str.trim() !== "" && /^[\p{L}\d]+$/u.test(str)
    // ** Checks if the string only has lower case letters */
    static isLower = (str: string) => /^\p{Ll}+$/u.test(str);
    // ** Checks if the string only has upper case letters */
    static isUpper = (str: string) => /^\p{Lu}+$/u.test(str);
    
    /** Capitalizes a string */
    static capitalize = (str: string) => str.trim().replace(/^./u,c => c.toUpperCase())
    /** Titles a string */
    static title = (str: string) => str.trim() !== "" ? str.toLowerCase().replace(/\b\w/g,c=>c.toUpperCase()) : str
    /** Removes quotation characters from string */
    static removeQuote = (str: string) => str.trim() !== "" ? str.replace(/^[\s"']+|[\s"']+$/g, "") : str
    /** Removes prefix from string */
    static removePrefix = (str: string, prefix: string) => prefix !== "" && str.startsWith(prefix) ? str.slice(prefix.length) : str
    /** Removes suffix from string */
    static removeSuffix = (str: string, suffix: string) => suffix !== "" && str.endsWith(suffix) ? str.slice(0,-suffix.length) : str

    // Text related code
    /**
     * Creates floating text
     * at specified coordinates.
     * Returns id of floating text.
     * @param {number} x
     * @param {number} y
     * @param {number} z
     * @param {NameTagInfo} text - the text to be displayed
     * @returns {string} entityId of the floating text mesh
     */
    static createFloatingText(x: number,y: number,z: number,text: NameTagInfo = this.#noTextSpecified) {
        if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) throw new BloxdCodeError("x, y and z must be numbers")
        const id = api.attemptCreateMeshEntity("Box",this.#floatingTextProperties)
        if (!id) throw new BloxdCodeError("Unable to create floating text")
        api.setPosition(id,x+0.5,y,z+0.5)
        try {  api.setTargetedPlayerSettingForEveryone(id,"nameTagInfo",text,true) } // Sets the nametag info for the tiny box
        catch (e) { throw new BloxdCodeError(e)}
        return id
    }
    /**
     * Updates the text displayed by the floating text.
     * @param {string} id - entityId of floating text mesh
     * @param {NameTagInfo} text - the new text to be displayed
     */
    static updateFloatingText(id: string,text: NameTagInfo = this.#noTextSpecified) {
        try { api.setTargetedPlayerSettingForEveryone(id,"nameTagInfo",text,true)
        } catch (e) { throw new BloxdCodeError(e) }
    }
    /**
     * Deletes a floating text entity.
     * @param {string} id - entityId of floating text mesh
     */ 
    static deleteFloatingText(id: string) {
        try { api.deleteMeshEntity(id) } 
        catch (e) { throw new BloxdCodeError(e) }
    } 
    /**
     * Gives an entity a name tag. 
     * Note that this will override any pre-existing nametags. 
     * @param {string} id - id of player/entity to override nametag
     * @param {NameTagInfo} nameTag - nameTag to override with. Uses NameTagInfo type. Read bloxd.io official code api for reference
     */
    static addNameTag(id:string,nameTag:NameTagInfo) {
        if (!nameTag) throw new BloxdCodeError("Specify the nametag")
        if (!id) throw new BloxdCodeError("Specify the id of the entity/player")
        try {  api.setTargetedPlayerSettingForEveryone(id,"nameTagInfo",nameTag,true) }
        catch (e) { throw new BloxdCodeError(e)}
    }
    /** 
     * Parses BloxdCodeTools' custom formatting into an object as part of the style argument in StyledText
     * @example BloxdCodeTools.parseFormatting("c:'green'|o:0.5") => {color:'green'|opacity:0.5}
     * @param {string} formatList - a list of formats present in the /{} format used in BloxdCodeTools custom text formatting
     * @returns {Record<string,number|string>} an object containing the converted styles
     */
    static parseFormatting(formatList:string) {
        const subFormats = formatList.split("|")
        const style: Record<string,number|string> = {}
        for (const subFormat of subFormats) { // Loops through each sub format like c:'green'
            if (!subFormat.includes(":")) throw new BloxdCodeError("Formatting must have colon")

            const colonIndex = subFormat.indexOf(":") // Separate formatting string into the type and the value e.g c, green
            const formatType = subFormat.slice(0,colonIndex).trim()
            const format = this.removeQuote(subFormat.slice(colonIndex+1)).trim()

            const convertedFormat = this.availableFormatTypes[formatType] // Convert to native bloxd io style type

            if (!convertedFormat) throw new BloxdCodeError(`Invalid format type: ${formatType}`)
            style[convertedFormat] = this.isNumber(format) ? Number(format) : format  // Converts the string to the number if possible
        }
        return style
    }
    /**
     * Custom text parser for efficiently styling text.
     * Makes it such that coders do not need to use bulky CustomTextStyling;
     * and can instead use formatting tags like /{c:"green"} directly in a string
     * This function helps to convert this formatted string 
     * into the native CustomTextStyling format used in bloxd.
     * @example BloxdCodeTools.parseFormattedText("/{c:'green'|o:0.5}Green and Translucent") => 
     * [{str: 'Green and Translucent' ,style: { color: "green", opacity: 0.5 }}].
     * @param {string} text - formatted text to be converted.
     * @returns {CustomTextStyling} converted CustomTextStyling object from the formatted string
    */
    static parseFormattedText(text:string) {
        let parts = text.split("/") 
        parts = parts[0] === "" ? parts.slice(1) : parts // Filter out "" if the string starts with "/" delimiter
        const formattedText: Array<string|Array<string>> = []
        for (const part of parts) {
            // Add the / if the coder used // for escaping the "/" character so it is not included in the formatting
            if (part === "") { 
                formattedText.push("/")
                continue
            }
            // If text does not have format tag append to formattedText, add to formattedText as normal text
            const index = part.indexOf("}")
            if (!part.startsWith("{") || index === -1) { 
                formattedText.push(part)
                continue
            }
            // Extract format (e.g c:"green",fW:"bold") and text
            const format = part.slice(1,index).trim() 
            const content = part.slice(index+1)
            if (!format || !content.trim()) { // If either has no format or no text, just add the text to formattedText
                formattedText.push(content)
                continue
            }
            formattedText.push([format,content])
        }
        let converted: CustomTextStyling = [];
        for (const chunk of formattedText) {
            if (Array.isArray(chunk)) { // Check if text has custom formatting applied
                converted.push({str:chunk[1],style:this.parseFormatting(chunk[0])})
            } else converted.push(chunk) // Else push it directly into the list
        }
        return converted
    }

    // Custom ranks
    /**
     * Gives a player a custom rank(s). 
     * savedToLobby=true if you want the custom rank to be saved only to the lobby
     * Note that this will override previous ranks (if any).
     * @example
     * BloxdCodeTools.addRank(api.myId,[{str:"[Custom Rank 2]",style:{color:"gold"}}]) 
     * @param {string} playerId - id of player to give custom rank to
     * @param {CustomTextStyling} rank - array of ranks to give to the player. 
     * @param {boolean} [savedToLobby] - optional argument for setting the ranks to be saved only to this lobby. Defaults to false
    */
    static addRank(playerId:string,rank:CustomTextStyling,savedToLobby:boolean = false) {
        if (!playerId) throw new BloxdCodeError("Specify the playerId")
        if (!Array.isArray(rank) || rank.length === 0 || rank.some(item => item === null || typeof item !== "object")) throw new BloxdCodeError("rank must an array (read up about CustomTextStyling)")
        const r: ChatTags = [rank]
        try {
            if (savedToLobby) {
                const ranks = JSON.parse(api.getLobbyDbValue("ranks") as string)
                ranks[playerId] = r
                api.setLobbyDbValue("ranks",JSON.stringify(ranks))
            } else { 
                api.setPlayerDbValue(playerId,"rank",JSON.stringify(r)) 
                // Add player to registry for player ranks
                const registry = JSON.parse(api.getLobbyDbValue("playerRegistry") as string)
                // In case the player already has a rank
                if (!registry.includes(playerId)) registry.push(playerId);
                api.setLobbyDbValue("playerRegistry",JSON.stringify(registry))
            }
            syncInternalCaches()
        } catch (e) { throw new BloxdCodeError(e)}
    }   
    /**
    * Get the custom rank(s) of a player.
    * savedToLobby=true if your custom rank was saved only to the lobby.
    * @param {string} playerId - id of player with the rank
    * @param {boolean} [savedToLobby] - optional argument specifying the rank is saved only to this lobby. Defaults to false
    * @returns {CustomTextStyling} an array containing the rank(s) of the player
    */
    static getRank(playerId:string,savedToLobby:boolean = false) {
        if (!playerId) throw new BloxdCodeError("Specify the playerId")
        if (savedToLobby) {
            const rank = JSON.parse(api.getLobbyDbValue("ranks") as string)[playerId]
            if (rank !== undefined) return rank[0]
            throw new BloxdCodeError("Custom rank was not saved to the lobby")
        } else {
            let rank: string | number;
            try { rank = api.getPlayerDbValue(playerId,"rank") as string
            } catch (e) {throw new BloxdCodeError("Custom rank was not saved to the player")}
            return JSON.parse(rank as string)[0]
        }
    }
    /** Get all lobby ranks */
    static getLobbyRanks = () => JSON.parse(api.getLobbyDbValue("ranks") as string)
    /** Get all player ranks */
    static getPlayerRanks() {
        const playerRanks = {}
        const playerRegistry = JSON.parse(api.getLobbyDbValue("playerRegistry") as string)
        for (const id of playerRegistry) {
            playerRanks[id] = JSON.parse(api.getPlayerDbValue(id,"rank") as string)
        }
        return playerRanks
    }
    /** 
     * Update the custom rank(s) of a player
     * @example BloxdCodeTools.updateRank(api.myId,[{str:"[Custom Rank 2]",style:{color:"gold"}}],true,true) => CustomTextStyling 
     * @param {string} playerId - id of player with the rank
     * @param {string} rank - new rank(s) to update with
     * @param {boolean} [savedToLobby] - optional argument specifying the rank is saved only to this lobby. Defaults to false.
     * @param {boolean} [returnOldRanks] - optional argument specifiying to return the old ranks of this type
     * @returns {CustomTextStyling} - The old rank(s) if specified
    */
    static updateRank(playerId:string,rank:CustomTextStyling,savedToLobby:boolean = false,returnOldRanks:boolean = false) {
        if (!playerId) throw new BloxdCodeError("Specify the playerId")
        if (!Array.isArray(rank) || rank.length === 0 || rank.some(item => item === null || typeof item !== "object")) throw new BloxdCodeError("rank must an array (read up about CustomTextStyling)")
        let oldRank: string | ChatTags;
        if (savedToLobby) {
            const ranks = JSON.parse(api.getLobbyDbValue("ranks") as string)
            oldRank = ranks[playerId]
            if (oldRank === undefined) throw new BloxdCodeError("Custom rank was not saved to the lobby")
            ranks[playerId] = [rank]
            api.setLobbyDbValue("ranks",JSON.stringify(ranks));
        } else {
            try { oldRank = api.getPlayerDbValue(playerId,"rank") as string
            } catch (e) {throw new BloxdCodeError("Custom rank was not saved to the player") }
            api.setPlayerDbValue(playerId,"rank",JSON.stringify([rank]))
            oldRank = JSON.parse(oldRank)
        }
        syncInternalCaches()
        if (returnOldRanks) return oldRank[0]
    } 
    /**
     * Remove custom rank(s) of a player.
     * @param {string} playerId - id of player with the rank
     * @param {boolean} [savedToLobby] - optional argument specifying the rank is saved only to this lobby. Defaults to false.
     */
    static removeRank(playerId:string,savedToLobby:boolean = false) {
        if (!playerId) throw new BloxdCodeError("Specify the playerId")
        if (savedToLobby) {
            const ranks = JSON.parse(api.getLobbyDbValue("ranks") as string)
            const rank = ranks[playerId]
            if (rank === undefined) throw new BloxdCodeError("Custom rank was not saved to the lobby")
            delete ranks[playerId]
            api.setLobbyDbValue("ranks",JSON.stringify(ranks))
        } else {
            let rank: string | number;
            try { rank = api.getPlayerDbValue(playerId,"rank")
            } catch (e) {throw new BloxdCodeError("Custom rank was not saved to the player")}
            api.deletePlayerDbValue(playerId,"rank")
            // Remove player from registry for player ranks
            const updatedRegistry = JSON.parse(api.getLobbyDbValue("playerRegistry") as string).filter(id=>id!==playerId)
            api.setLobbyDbValue("playerRegistry",JSON.stringify(updatedRegistry))
        }
        syncInternalCaches()
    }
    /**
     * Deletes all custom ranks for lobby
     * @param {boolean} [returnValues] - optional argument specifiying to return the values that were previously stored. Defaults to false
     * @returns {Record<string, ChatTags> | undefined}
    */
    static deleteLobbyRanks(returnValues: boolean = false) {
        const lobbyRanks = JSON.parse(api.getLobbyDbValue("ranks") as string)
        api.setLobbyDbValue("ranks",'{}')
        syncLobbyCache()
        if (returnValues) return lobbyRanks
    }
    /**
     * Deletes all custom ranks for player
     * @param {boolean} [returnValues] - optional argument specifiying to return the values that were previously stored. Defaults to false
     * @returns {Record<string, ChatTags> | undefined}
    */
    static deletePlayerRanks(returnValues: boolean = false) {
        const playerRanks = {}
        const playerRegistry = JSON.parse(api.getLobbyDbValue("playerRegistry") as string) 
        for (const id of playerRegistry) { // Iterate through player registry for ids that have player-specific ranks
            playerRanks[id] = JSON.parse(api.getPlayerDbValue(id,"rank") as string)
            api.deletePlayerDbValue(id,"rank")
        }
        api.setLobbyDbValue("playerRegistry","[]")
        syncPlayerCache()
        if (returnValues) return playerRanks
    }
    /**
     * Deletes all custom ranks for both lobby and players
     * @param {boolean} [returnValues] - optional argument specifiying to return the values that were previously stored. Defaults to false
     * @returns {Record<string, Record<string, ChatTags>> | undefined}
    */
    static deleteAllRanks(returnValues: boolean = false) {
        const lobbyRanks = this.deleteLobbyRanks(returnValues)
        const playerRanks = this.deletePlayerRanks(returnValues)
        if (returnValues) return {"Lobby":lobbyRanks,"Player":playerRanks}
    }
    /** 
     * Updates cache syncing interval for ranks. 
     * @param {number|boolean} ms - time in milliseconds. Leave it blank to reset the interval to default or leave it as 'false' to toggle it off
    */
    static updateSyncInterval(ms: number | boolean = this.#defaultSyncInterval) {
        if (ms !== false && (!Number.isSafeInteger(ms) || ms as number <= 0)) throw new BloxdCodeError("ms must be a positive integer or boolean")
        clearInterval(globalThis.cacheSyncId)
        if (ms === false) return // Only add a new interval if ms is a number, else, it is treated as interval toggled off
        globalThis.cacheSyncId = setInterval(syncInternalCaches, ms as number)
    }
}
