# BloxdCodeTools
## Overview

A simple utility library that provides pre-written systems for functionalities like custom ranks so that bloxd.io coders don’t need redesign systems for each custom game.

### What’s Included

35 Class methods<br>
3 Functions for syncing the library’s internal caches<br>
1 Custom BloxdCodeError class<br>
(to signify errors coming solely from BloxdCodeTools)

### Class Methods

Accessed via BloxdCodeTools.ClassMethod (where ClassMethod is the name of the method, e.g BloxdCodeTools.addRank)<br>
Read the documentation provided for each method in the Typescript file.

### Functions

syncPlayerCache - Syncs internal object containing data for player-specific ranks<br>
syncLobbyCache - Syncs internal object containing data for lobby-only ranks<br>
syncInternalCaches - Syncs both player and lobby caches

### BloxdCodeError

A class used to signify errors raised by BloxdCodeTools itself, allowing coders to distinguish errors from the library to other errors with a different origin.

### Links to my accounts

Reddit: https://www.reddit.com/user/TheRogueViking/
Discord: therogueviking_official

Feel free to ask questions about how to use the library/suggest improvements to the library.

