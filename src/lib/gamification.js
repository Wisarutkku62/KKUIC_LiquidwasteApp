export const RANKS = [
  { name: 'มือใหม่หัดแยก', eng: 'Rookie', minPoints: 0, color: 'text-slate-600', bg: 'bg-slate-100', badge: '🌱' },
  { name: 'ผู้พิทักษ์ถังสะอาด', eng: 'Water Saver', minPoints: 100, color: 'text-sky-600', bg: 'bg-sky-100', badge: '💧' },
  { name: 'อัศวินลดคาร์บอน', eng: 'Carbon Knight', minPoints: 300, color: 'text-emerald-600', bg: 'bg-emerald-100', badge: '🛡️' },
  { name: 'ตำนานรักษ์โลก', eng: 'Eco Legend', minPoints: 600, color: 'text-amber-600', bg: 'bg-amber-100', badge: '👑' },
]

export function getRankInfo(lifetimePoints = 0) {
  let currentRank = RANKS[0]
  let nextRank = null

  for (let i = 0; i < RANKS.length; i++) {
    if (lifetimePoints >= RANKS[i].minPoints) {
      currentRank = RANKS[i]
      nextRank = RANKS[i + 1] || null
    }
  }

  let progress = 100
  let pointsToNext = 0

  if (nextRank) {
    const range = nextRank.minPoints - currentRank.minPoints
    const earnedInRank = lifetimePoints - currentRank.minPoints
    progress = Math.min(100, Math.round((earnedInRank / range) * 100))
    pointsToNext = nextRank.minPoints - lifetimePoints
  }

  return { currentRank, nextRank, progress, pointsToNext }
}

export function calculateActivityReward(user) {
  const basePoints = 10
  const todayStr = new Date().toLocaleDateString('en-CA')
  const lastDateStr = user.last_activity_date

  let newStreak = user.current_streak || 0

  if (!lastDateStr) {
    newStreak = 1
  } else if (lastDateStr === todayStr) {
    newStreak = user.current_streak
  } else {
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    const yesterdayStr = yesterday.toLocaleDateString('en-CA')

    if (lastDateStr === yesterdayStr) {
      newStreak += 1
    } else {
      newStreak = 1
    }
  }

  let multiplier = 1
  if (newStreak >= 7) multiplier = 2
  else if (newStreak >= 3) multiplier = 1.5

  const pointsEarned = Math.round(basePoints * multiplier)

  return {
    pointsEarned,
    newStreak,
    multiplier,
    todayStr,
  }
}