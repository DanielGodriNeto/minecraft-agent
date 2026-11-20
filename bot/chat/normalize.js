// Lowercase and strip accents (NFD, drop combining marks).
const normalize = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

module.exports = { normalize }
