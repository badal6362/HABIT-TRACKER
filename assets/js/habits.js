(function () {
  "use strict";

  var STORAGE_PREFIX = "habittrack:habits:";
  var CATEGORY_OPTIONS = ["Health", "Learning", "Work", "Mindset", "Lifestyle"];
  var TIME_OPTIONS = ["morning", "afternoon", "evening", "anytime"];
  var DIFFICULTY_OPTIONS = ["easy", "medium", "hard"];

  var COLOR_MAP = {
    blue: "#2563eb",
    green: "#16a34a",
    orange: "#ea580c",
    pink: "#db2777",
    teal: "#0ea5a4",
    violet: "#7c3aed"
  };

  var XP_BY_DIFFICULTY = {
    easy: 10,
    medium: 18,
    hard: 28
  };

  var MOODS = [
    { id: "drained", label: "Drained", emoji: "\ud83d\ude2b", score: 1 },
    { id: "low", label: "Low", emoji: "\ud83d\ude15", score: 2 },
    { id: "steady", label: "Steady", emoji: "\ud83d\ude0c", score: 3 },
    { id: "good", label: "Good", emoji: "\ud83d\ude42", score: 4 },
    { id: "energized", label: "Energized", emoji: "\ud83e\udd29", score: 5 }
  ];

  var state = {
    email: "",
    store: null,
    filteredHabits: [],
    searchTerm: "",
    categoryFilter: "all",
    statusFilter: "all",
    pendingDeleteHabitId: "",
    draggedHabitId: "",
    lastCompletedAnimationId: "",
    elements: {},
    callbacks: {
      onToast: function () {},
      onStatsChange: function () {},
      onDeleteRequested: function () {},
      onProgress: function () {},
      onEditRequested: function () {}
    }
  };

  function safeParse(value, fallback) {
    if (!value) {
      return fallback;
    }

    try {
      return JSON.parse(value);
    } catch (error) {
      return fallback;
    }
  }

  function toIsoDate(date) {
    return date.toISOString().split("T")[0];
  }

  function getToday() {
    return toIsoDate(new Date());
  }

  function shiftDate(isoDate, offset) {
    var date = new Date(isoDate + "T00:00:00");
    date.setDate(date.getDate() + offset);
    return toIsoDate(date);
  }

  function getLastNDates(totalDays) {
    var result = [];
    var today = getToday();
    var index;

    for (index = totalDays - 1; index >= 0; index -= 1) {
      result.push(shiftDate(today, -index));
    }

    return result;
  }

  function shortDateLabel(isoDate) {
    return new Date(isoDate + "T00:00:00").toLocaleDateString(undefined, {
      month: "short",
      day: "numeric"
    });
  }

  function weekdayLabel(isoDate) {
    return new Date(isoDate + "T00:00:00").toLocaleDateString(undefined, {
      weekday: "long"
    });
  }

  function createId(prefix) {
    return (prefix || "item") + "_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function capitalize(value) {
    return String(value || "").charAt(0).toUpperCase() + String(value || "").slice(1);
  }

  function average(values) {
    if (!values.length) {
      return 0;
    }

    return values.reduce(function (sum, value) {
      return sum + value;
    }, 0) / values.length;
  }

  function variance(values) {
    if (values.length < 2) {
      return 0;
    }

    var mean = average(values);
    return average(values.map(function (value) {
      return Math.pow(value - mean, 2);
    }));
  }

  function uniqueStrings(values) {
    return Array.from(new Set((values || []).filter(function (value) {
      return typeof value === "string" && value.trim();
    }).map(function (value) {
      return value.trim();
    })));
  }

  function createDefaultStore() {
    return {
      version: 2,
      habits: [],
      bundles: [],
      moodLog: {},
      gamification: {
        xp: 0,
        streakSaves: 0
      },
      focusSessions: []
    };
  }

  function normalizeTags(tags) {
    if (Array.isArray(tags)) {
      return uniqueStrings(tags);
    }

    if (typeof tags === "string") {
      return uniqueStrings(tags.split(","));
    }

    return [];
  }

  function uniqueSortedDates(dates) {
    return Array.from(new Set((dates || []).filter(function (value) {
      return typeof value === "string";
    }))).sort();
  }

  function calculateCurrentStreak(dates) {
    var sorted = uniqueSortedDates(dates);
    if (!sorted.length) {
      return 0;
    }

    var set = new Set(sorted);
    var cursor = getToday();

    if (!set.has(cursor)) {
      cursor = shiftDate(cursor, -1);
      if (!set.has(cursor)) {
        return 0;
      }
    }

    var streak = 0;
    while (set.has(cursor)) {
      streak += 1;
      cursor = shiftDate(cursor, -1);
    }

    return streak;
  }

  function calculateLongestStreak(dates) {
    var sorted = uniqueSortedDates(dates);
    var current = 0;
    var longest = 0;
    var index;

    for (index = 0; index < sorted.length; index += 1) {
      if (index > 0 && sorted[index] === shiftDate(sorted[index - 1], 1)) {
        current += 1;
      } else {
        current = 1;
      }

      if (current > longest) {
        longest = current;
      }
    }

    return longest;
  }

  function normalizeHabit(habit) {
    var source = habit && typeof habit === "object" ? habit : {};
    var completedDates = [];

    if (Array.isArray(source.completedDates)) {
      completedDates = completedDates.concat(source.completedDates);
    }

    if (typeof source.lastCompleted === "string") {
      completedDates.push(source.lastCompleted);
    }

    var category = source.category === "Productivity" ? "Work" : source.category;
    if (CATEGORY_OPTIONS.indexOf(category) < 0) {
      category = "Work";
    }

    var normalizedDates = uniqueSortedDates(completedDates);

    return {
      id: source.id || createId("habit"),
      name: source.name || source.text || "Untitled Habit",
      category: category,
      color: COLOR_MAP[source.color] ? source.color : "blue",
      timeOfDay: TIME_OPTIONS.indexOf(source.timeOfDay) >= 0 ? source.timeOfDay : "anytime",
      difficulty: DIFFICULTY_OPTIONS.indexOf(source.difficulty) >= 0 ? source.difficulty : "medium",
      tags: normalizeTags(source.tags),
      notes: typeof source.notes === "string" ? source.notes.trim() : "",
      createdAt: source.createdAt || new Date().toISOString(),
      completedDates: normalizedDates,
      streak: Math.max(Number(source.streak) || 0, calculateCurrentStreak(normalizedDates)),
      longestStreak: Math.max(Number(source.longestStreak) || 0, calculateLongestStreak(normalizedDates))
    };
  }

  function normalizeBundle(bundle, habitIds) {
    var source = bundle && typeof bundle === "object" ? bundle : {};
    var ids = uniqueStrings(source.habitIds);

    if (Array.isArray(habitIds)) {
      ids = ids.filter(function (id) {
        return habitIds.indexOf(id) >= 0;
      });
    }

    return {
      id: source.id || createId("bundle"),
      name: source.name || "Untitled Routine",
      color: COLOR_MAP[source.color] ? source.color : "teal",
      habitIds: ids,
      createdAt: source.createdAt || new Date().toISOString()
    };
  }

  function normalizeStore(input) {
    var source = Array.isArray(input) ? { habits: input } : input;
    var base = source && typeof source === "object" ? source : createDefaultStore();
    var store = createDefaultStore();
    var habitIds;

    store.habits = (Array.isArray(base.habits) ? base.habits : []).map(normalizeHabit);
    habitIds = store.habits.map(function (habit) {
      return habit.id;
    });

    store.bundles = (Array.isArray(base.bundles) ? base.bundles : []).map(function (bundle) {
      return normalizeBundle(bundle, habitIds);
    }).filter(function (bundle) {
      return bundle.habitIds.length > 0;
    });

    if (base.moodLog && typeof base.moodLog === "object") {
      Object.keys(base.moodLog).forEach(function (date) {
        if (getMoodOption(base.moodLog[date])) {
          store.moodLog[date] = base.moodLog[date];
        }
      });
    }

    store.gamification.xp = Math.max(0, Number(base.gamification && base.gamification.xp) || 0);
    store.gamification.streakSaves = Math.max(0, Number(base.gamification && base.gamification.streakSaves) || 0);
    store.focusSessions = Array.isArray(base.focusSessions) ? base.focusSessions.map(function (session) {
      return {
        minutes: Math.max(1, Number(session.minutes) || 25),
        completedAt: session.completedAt || new Date().toISOString()
      };
    }) : [];

    return store;
  }

  function getStorageKey() {
    return STORAGE_PREFIX + state.email;
  }

  function saveStore() {
    localStorage.setItem(getStorageKey(), JSON.stringify(state.store));
  }

  function loadStore() {
    var stored = safeParse(localStorage.getItem(getStorageKey()), null);

    if (!stored) {
      stored = safeParse(localStorage.getItem("habits"), []);
    }

    state.store = normalizeStore(stored);
    saveStore();
  }

  function getMoodOption(id) {
    return MOODS.find(function (mood) {
      return mood.id === id;
    }) || null;
  }

  function getMoodScore(id) {
    var option = getMoodOption(id);
    return option ? option.score : 0;
  }

  function findHabit(id) {
    return state.store.habits.find(function (habit) {
      return habit.id === id;
    });
  }

  function findBundle(id) {
    return state.store.bundles.find(function (bundle) {
      return bundle.id === id;
    });
  }

  function isCompletedOnDate(habit, isoDate) {
    return habit.completedDates.indexOf(isoDate) >= 0;
  }

  function isCompletedToday(habit) {
    return isCompletedOnDate(habit, getToday());
  }

  function getCompletionMap() {
    var map = {};

    state.store.habits.forEach(function (habit) {
      habit.completedDates.forEach(function (date) {
        map[date] = (map[date] || 0) + 1;
      });
    });

    return map;
  }

  function getDailyStreak(completionMap) {
    var map = completionMap || getCompletionMap();
    var streak = 0;
    var cursor = getToday();

    while ((map[cursor] || 0) > 0) {
      streak += 1;
      cursor = shiftDate(cursor, -1);
    }

    return streak;
  }

  function getLevelData(xp) {
    var totalXp = Math.max(0, Number(xp) || 0);
    var level = 1;
    var need = 120;
    var remaining = totalXp;

    while (remaining >= need) {
      remaining -= need;
      level += 1;
      need = 120 + (level - 1) * 40;
    }

    return {
      level: level,
      xp: totalXp,
      xpIntoLevel: remaining,
      nextLevelXp: need,
      remainingXp: need - remaining,
      progress: need ? Math.round((remaining / need) * 100) : 100
    };
  }

  function getRewardMilestones(xp) {
    return [120, 320, 620, 980].map(function (threshold, index) {
      return {
        id: "reward_" + threshold,
        title: ["Momentum", "Builder", "Strategist", "Master"][index],
        threshold: threshold,
        unlocked: xp >= threshold
      };
    });
  }

  function getHabitsWindowRate(habit, totalDays) {
    var dates = getLastNDates(totalDays);
    var count = dates.reduce(function (sum, date) {
      return sum + (isCompletedOnDate(habit, date) ? 1 : 0);
    }, 0);

    return totalDays ? Math.round((count / totalDays) * 100) : 0;
  }

  function daysSince(dateIso) {
    if (!dateIso) {
      return 999;
    }

    var current = new Date(getToday() + "T00:00:00").getTime();
    var target = new Date(dateIso + "T00:00:00").getTime();
    return Math.max(0, Math.round((current - target) / 86400000));
  }

  function buildMoodInsights(completionMap) {
    var dates = Object.keys(state.store.moodLog).sort();
    var insights = [];
    var bestDelta = null;
    var bestConsistency = null;

    if (dates.length < 3 || !state.store.habits.length) {
      return ["Log mood for a few days to reveal which habits change how you feel."];
    }

    state.store.habits.forEach(function (habit) {
      var onDays = [];
      var offDays = [];

      dates.forEach(function (date) {
        var score = getMoodScore(state.store.moodLog[date]);
        if (!score) {
          return;
        }

        if (isCompletedOnDate(habit, date)) {
          onDays.push(score);
        } else {
          offDays.push(score);
        }
      });

      if (onDays.length >= 2 && offDays.length >= 2) {
        var delta = average(onDays) - average(offDays);
        if (!bestDelta || delta > bestDelta.delta) {
          bestDelta = { habit: habit, delta: delta };
        }

        var stabilityGain = variance(offDays) - variance(onDays);
        if (!bestConsistency || stabilityGain > bestConsistency.delta) {
          bestConsistency = { habit: habit, delta: stabilityGain };
        }
      }
    });

    if (bestDelta && bestDelta.delta > 0.3) {
      insights.push(
        "You feel better on days you complete " +
          bestDelta.habit.name +
          " (" +
          bestDelta.delta.toFixed(1) +
          " mood points higher on average)."
      );
    }

    if (bestConsistency && bestConsistency.delta > 0.08) {
      insights.push(bestConsistency.habit.name + " appears to stabilize your mood more than your average day.");
    }

    var highDays = [];
    var lowDays = [];
    dates.forEach(function (date) {
      var score = getMoodScore(state.store.moodLog[date]);
      var total = completionMap[date] || 0;
      if (!score) {
        return;
      }

      if (total >= 2) {
        highDays.push(score);
      } else {
        lowDays.push(score);
      }
    });

    if (highDays.length >= 2 && lowDays.length >= 2 && average(highDays) > average(lowDays) + 0.25) {
      insights.push("Higher-completion days correlate with stronger mood scores for you.");
    }

    return insights.length ? insights : ["Mood correlation will sharpen as you log more days."];
  }

  function buildCoach(summary) {
    var items = [];
    var timeMap = {};
    var staleHabit = null;
    var hardHabit = null;
    var bestTime = null;
    var bestCategory = null;
    var categoryRates = {};

    if (!summary.totalHabits) {
      return {
        headline: "Start with one habit.",
        subheadline: "Once you log routines, mood, and completions, the coach will generate personalized guidance.",
        items: ["Create your first habit to activate coaching, analytics, and gamification."]
      };
    }

    state.store.habits.forEach(function (habit) {
      var rate = getHabitsWindowRate(habit, 14);
      var lastDone = habit.completedDates.length ? habit.completedDates[habit.completedDates.length - 1] : "";
      var skippedDays = daysSince(lastDone || habit.createdAt.split("T")[0]);

      if (!timeMap[habit.timeOfDay]) {
        timeMap[habit.timeOfDay] = { total: 0, count: 0 };
      }
      timeMap[habit.timeOfDay].total += rate;
      timeMap[habit.timeOfDay].count += 1;

      if (!categoryRates[habit.category]) {
        categoryRates[habit.category] = { total: 0, count: 0 };
      }
      categoryRates[habit.category].total += rate;
      categoryRates[habit.category].count += 1;

      if ((!staleHabit || skippedDays > staleHabit.days) && skippedDays >= 3) {
        staleHabit = { habit: habit, days: skippedDays };
      }

      if (habit.difficulty === "hard" && rate < 30 && (!hardHabit || rate < hardHabit.rate)) {
        hardHabit = { habit: habit, rate: rate };
      }
    });

    Object.keys(timeMap).forEach(function (timeOfDay) {
      var score = Math.round(timeMap[timeOfDay].total / timeMap[timeOfDay].count);
      if (!bestTime || score > bestTime.score) {
        bestTime = { label: timeOfDay, score: score };
      }
    });

    Object.keys(categoryRates).forEach(function (category) {
      var score = Math.round(categoryRates[category].total / categoryRates[category].count);
      if (!bestCategory || score > bestCategory.score) {
        bestCategory = { label: category, score: score };
      }
    });

    if (bestTime && bestTime.score > 0 && bestTime.label !== "anytime") {
      items.push("You are most consistent in the " + bestTime.label + ". Use that window for new habits.");
    }

    if (staleHabit) {
      items.push(staleHabit.habit.name + " has been skipped for " + staleHabit.days + " days. Reduce friction or attach it to a routine.");
    }

    if (hardHabit) {
      items.push(hardHabit.habit.name + " is marked hard and is below 30% success. Try a smaller version for one week.");
    }

    if (bestCategory && bestCategory.score > 0) {
      items.push(bestCategory.label + " habits are carrying the strongest momentum right now.");
    }

    if (summary.dailyStreak === 0 && summary.totalCompleted > 0) {
      items.push("Your streak is cold today. A single completion will restart momentum immediately.");
    }

    if (!items.length) {
      items.push("You are building steady momentum. Keep reinforcing the routines that already feel easy.");
    }

    function summarizeCoachHeadline(message) {
      var text = (message || "").trim().replace(/\.$/, "");
      var hardMatch = text.match(/^(.*?) is marked hard/i);
      var staleMatch = text.match(/^(.*?) has been skipped for (\d+) days/i);
      var bestWindowMatch = text.match(/^You are most consistent in the (morning|afternoon|evening)/i);

      if (hardMatch && hardMatch[1]) {
        return "Scale down " + hardMatch[1] + " this week.";
      }

      if (staleMatch && staleMatch[1]) {
        return "Restart " + staleMatch[1] + " today.";
      }

      if (bestWindowMatch && bestWindowMatch[1]) {
        return capitalize(bestWindowMatch[1]) + " is your best window.";
      }

      if (text.length <= 56) {
        return text + ".";
      }

      return text.slice(0, 53).trim() + "...";
    }

    return {
      headline: summarizeCoachHeadline(items[0]),
      subheadline: "These suggestions are generated from completion timing, streak risk, and difficulty friction.",
      items: items.slice(0, 4)
    };
  }

  function buildSmartInsights(summary, moodInsights) {
    var items = [];
    var weeklyDelta = summary.currentWeekTotal - summary.previousWeekTotal;

    items.push("You perform best on " + summary.bestWeekday + ".");

    if (weeklyDelta > 0) {
      items.push("You are up " + weeklyDelta + " completions versus the previous 7 days.");
    } else if (weeklyDelta < 0) {
      items.push("You are down " + Math.abs(weeklyDelta) + " completions versus the previous 7 days.");
    } else {
      items.push("Your weekly completion volume is holding steady.");
    }

    if (summary.topCategory) {
      items.push(summary.topCategory + " is your highest-output category over the last 21 days.");
    }

    if (moodInsights.length && moodInsights[0].indexOf("Log mood") !== 0) {
      items.push(moodInsights[0]);
    }

    return items.slice(0, 4);
  }

  function buildHeatmapWeeks(completionMap) {
    var dates = getLastNDates(84);
    var max = 0;
    var weeks = [];
    var index;

    dates.forEach(function (date) {
      if ((completionMap[date] || 0) > max) {
        max = completionMap[date] || 0;
      }
    });

    var cells = dates.map(function (date) {
      var count = completionMap[date] || 0;
      var intensity = 0;
      if (count > 0) {
        intensity = max <= 1 ? 4 : Math.min(4, 1 + Math.floor((count / max) * 3));
      }

      return {
        date: date,
        intensity: intensity,
        label: shortDateLabel(date) + " - " + count + " completions"
      };
    });

    for (index = 0; index < cells.length; index += 7) {
      weeks.push({ days: cells.slice(index, index + 7) });
    }

    return weeks;
  }

  function buildAchievementCandidates(summary) {
    var candidates = [];

    if (summary.totalHabits >= 1) {
      candidates.push({ id: "first-habit", title: "System Starter", description: "Create your first habit." });
    }
    if (summary.totalCompleted >= 1) {
      candidates.push({ id: "first-completion", title: "First Momentum", description: "Complete your first habit." });
    }
    if (summary.totalCompleted >= 25) {
      candidates.push({ id: "completion-25", title: "Consistency Builder", description: "Reach 25 total completions." });
    }
    if (summary.dailyStreak >= 7) {
      candidates.push({ id: "daily-streak-7", title: "7-Day Run", description: "Complete at least one habit for 7 days in a row." });
    }
    if (summary.longestStreak >= 14) {
      candidates.push({ id: "longest-streak-14", title: "Streak Architect", description: "Reach a 14-day habit streak." });
    }
    if (summary.moodDays >= 5) {
      candidates.push({ id: "mood-mapper", title: "Mood Mapper", description: "Log mood for 5 different days." });
    }
    if (state.store.bundles.length >= 1) {
      candidates.push({ id: "bundle-builder", title: "Routine Designer", description: "Create your first routine bundle." });
    }
    if (summary.level >= 3) {
      candidates.push({ id: "level-3", title: "Level 3", description: "Reach level 3." });
    }
    if (state.store.focusSessions.length >= 3) {
      candidates.push({ id: "focus-3", title: "Deep Worker", description: "Complete 3 focus sessions." });
    }
    if (summary.successRate >= 80 && summary.totalHabits >= 3) {
      candidates.push({ id: "precision-week", title: "Precision Week", description: "Maintain an 80% success rate with 3+ habits." });
    }

    return candidates;
  }

  function getStats() {
    var completionMap = getCompletionMap();
    var last7 = getLastNDates(7);
    var previous7 = getLastNDates(14).slice(0, 7);
    var last21 = getLastNDates(21);
    var weekdays = {};
    var categoryCounts = {};
    var totalHabits = state.store.habits.length;
    var completedToday = state.store.habits.filter(isCompletedToday).length;
    var productivity = totalHabits ? Math.round((completedToday / totalHabits) * 100) : 0;
    var totalCompleted = 0;
    var longestStreak = 0;
    var totalWindowCompleted = 0;
    var topCategory = "";

    state.store.habits.forEach(function (habit) {
      totalCompleted += habit.completedDates.length;
      longestStreak = Math.max(longestStreak, habit.longestStreak);

      last21.forEach(function (date) {
        if (isCompletedOnDate(habit, date)) {
          totalWindowCompleted += 1;
          categoryCounts[habit.category] = (categoryCounts[habit.category] || 0) + 1;
        }
      });
    });

    Object.keys(categoryCounts).forEach(function (category) {
      if (!topCategory || categoryCounts[category] > categoryCounts[topCategory]) {
        topCategory = category;
      }
    });

    Object.keys(completionMap).forEach(function (date) {
      var day = weekdayLabel(date);
      weekdays[day] = (weekdays[day] || 0) + completionMap[date];
    });

    var bestWeekday = Object.keys(weekdays).sort(function (left, right) {
      return (weekdays[right] || 0) - (weekdays[left] || 0);
    })[0] || "No pattern yet";

    var dailyStreak = getDailyStreak(completionMap);
    var successRate = totalHabits ? Math.round((totalWindowCompleted / (totalHabits * 21)) * 100) : 0;
    var levelData = getLevelData(state.store.gamification.xp);
    var moodInsights = buildMoodInsights(completionMap);
    var recentFocusSessions = state.store.focusSessions.filter(function (session) {
      var completedAt = session && session.completedAt ? toIsoDate(new Date(session.completedAt)) : "";
      return last7.indexOf(completedAt) >= 0;
    });
    var habitRates = state.store.habits.map(function (habit) {
      var lastDone = habit.completedDates.length ? habit.completedDates[habit.completedDates.length - 1] : "";

      return {
        name: habit.name,
        rate: getHabitsWindowRate(habit, 14),
        daysSinceDone: daysSince(lastDone || (habit.createdAt || "").split("T")[0])
      };
    }).sort(function (left, right) {
      if (left.rate === right.rate) {
        return right.daysSinceDone - left.daysSinceDone;
      }

      return left.rate - right.rate;
    });
    var worstHabit = habitRates[0] || null;
    var totalFocusMinutes = state.store.focusSessions.reduce(function (sum, session) {
      return sum + Math.max(1, Number(session.minutes) || 25);
    }, 0);
    var weeklyFocusMinutes = recentFocusSessions.reduce(function (sum, session) {
      return sum + Math.max(1, Number(session.minutes) || 25);
    }, 0);
    var summary = {
      totalHabits: totalHabits,
      completedToday: completedToday,
      productivity: productivity,
      totalCompleted: totalCompleted,
      longestStreak: longestStreak,
      dailyStreak: dailyStreak,
      successRate: successRate,
      bestWeekday: bestWeekday,
      currentWeekTotal: last7.reduce(function (sum, date) {
        return sum + (completionMap[date] || 0);
      }, 0),
      previousWeekTotal: previous7.reduce(function (sum, date) {
        return sum + (completionMap[date] || 0);
      }, 0),
      topCategory: topCategory,
      moodDays: Object.keys(state.store.moodLog).length,
      level: levelData.level,
      xp: state.store.gamification.xp
    };

    var coach = buildCoach(summary);
    var smartInsights = buildSmartInsights(summary, moodInsights);
    var ratioLabels = Object.keys(categoryCounts);
    var ratioValues = ratioLabels.map(function (category) {
      return categoryCounts[category];
    });
    var todayMood = getMoodOption(state.store.moodLog[getToday()]);
    var completionTrendDelta = summary.currentWeekTotal - summary.previousWeekTotal;
    var completionTrendLabel = completionTrendDelta > 0
      ? "Up " + completionTrendDelta + " vs last week"
      : completionTrendDelta < 0
        ? "Down " + Math.abs(completionTrendDelta) + " vs last week"
        : "Flat vs last week";
    var habitDNA = summary.successRate >= 78 && summary.dailyStreak >= 5
      ? {
          title: "Consistent Performer",
          description: "You sustain habits with strong daily reliability."
        }
      : summary.currentWeekTotal > summary.previousWeekTotal
        ? {
            title: "Momentum Builder",
            description: "Your execution is improving week over week."
          }
        : summary.totalCompleted >= 12
          ? {
              title: "Adaptive Optimizer",
              description: "You keep moving even when your routine shifts."
            }
          : {
              title: "Fresh Starter",
              description: "Your habit system is early, but the signal is forming."
            };
    var timeLeakAlert = worstHabit
      ? (worstHabit.daysSinceDone >= 4 || worstHabit.rate < 35
          ? "You often skip " + worstHabit.name + "."
          : worstHabit.name + " needs attention before it turns into a leak.")
      : "No time leaks detected yet.";

    return {
      totalHabits: totalHabits,
      completedToday: completedToday,
      productivity: productivity,
      successRate: successRate,
      longestStreak: longestStreak,
      totalCompleted: totalCompleted,
      dailyStreak: dailyStreak,
      pendingHabits: Math.max(0, totalHabits - completedToday),
      bestWeekday: bestWeekday,
      level: levelData.level,
      xp: state.store.gamification.xp,
      totalFocusSessions: state.store.focusSessions.length,
      totalFocusMinutes: totalFocusMinutes,
      weeklyFocusSessions: recentFocusSessions.length,
      weeklyFocusMinutes: weeklyFocusMinutes,
      levelProgress: levelData.progress,
      xpToNextLevel: levelData.remainingXp,
      rewardMilestones: getRewardMilestones(state.store.gamification.xp),
      mood: todayMood,
      moodInsights: moodInsights,
      smartInsights: smartInsights,
      bestDayPerformance: bestWeekday,
      worstHabit: worstHabit
        ? worstHabit.name + " (" + worstHabit.rate + "%)"
        : "Not enough habit data",
      completionTrend: completionTrendLabel,
      completionTrendDelta: completionTrendDelta,
      habitDNA: habitDNA,
      timeLeakAlert: timeLeakAlert,
      coach: coach,
      achievementCandidates: buildAchievementCandidates(summary),
      analytics: {
        weeklyLabels: last7.map(shortDateLabel),
        weeklyValues: last7.map(function (date) {
          return completionMap[date] || 0;
        }),
        ratioLabels: ratioLabels.length ? ratioLabels : ["No data"],
        ratioValues: ratioValues.length ? ratioValues : [0],
        longestStreak: longestStreak,
        totalCompleted: totalCompleted,
        successRate: successRate,
        bestWeekday: bestWeekday,
        heatmapWeeks: buildHeatmapWeeks(completionMap),
        smartInsights: smartInsights,
        moodInsights: moodInsights
      }
    };
  }

  function applyFilters() {
    var search = state.searchTerm.trim().toLowerCase();

    state.filteredHabits = state.store.habits.filter(function (habit) {
      var matchesSearch = !search ||
        habit.name.toLowerCase().indexOf(search) >= 0 ||
        habit.notes.toLowerCase().indexOf(search) >= 0 ||
        habit.tags.join(" ").toLowerCase().indexOf(search) >= 0;
      var matchesCategory = state.categoryFilter === "all" || habit.category === state.categoryFilter;
      var matchesStatus = state.statusFilter === "all" ||
        (state.statusFilter === "complete" && isCompletedToday(habit)) ||
        (state.statusFilter === "pending" && !isCompletedToday(habit));
      return matchesSearch && matchesCategory && matchesStatus;
    });
  }

  function buildMiniCalendar(habit) {
    return getLastNDates(7).map(function (date) {
      return '<span class="calendar-cell ' + (isCompletedOnDate(habit, date) ? "done" : "") + '" title="' + shortDateLabel(date) + '"></span>';
    }).join("");
  }

  function buildHabitItem(habit) {
    var completed = isCompletedToday(habit);
    var rate = getHabitsWindowRate(habit, 14);
    var tags = habit.tags.map(function (tag) {
      return '<span class="habit-pill">' + escapeHtml(tag) + "</span>";
    }).join("");
    var notes = habit.notes ? '<p class="habit-notes">' + escapeHtml(habit.notes) + "</p>" : "";

    return (
      '<li class="habit-item' +
      (completed ? " is-complete" : "") +
      (state.lastCompletedAnimationId === habit.id ? " habit-complete-pop" : "") +
      '" data-id="' +
      habit.id +
      '" draggable="true" style="--habit-color:' +
      COLOR_MAP[habit.color] +
      ';">' +
      '<div class="habit-top">' +
      '<div class="habit-main">' +
      '<span class="habit-color-dot"></span>' +
      "<div>" +
      '<p class="habit-title">' + escapeHtml(habit.name) + "</p>" +
      notes +
      "</div>" +
      "</div>" +
      '<div class="habit-actions">' +
      '<button type="button" class="habit-action-btn complete" data-action="complete">' + (completed ? "Done today" : "Complete") + "</button>" +
      '<button type="button" class="habit-action-btn" data-action="edit">Edit</button>' +
      '<button type="button" class="habit-action-btn delete" data-action="delete">Delete</button>' +
      "</div>" +
      "</div>" +
      '<div class="habit-meta">' +
      '<span class="habit-pill">' + habit.category + "</span>" +
      '<span class="habit-pill">' + capitalize(habit.timeOfDay) + "</span>" +
      '<span class="habit-pill">' + capitalize(habit.difficulty) + "</span>" +
      '<span class="habit-pill">Streak ' + habit.streak + "</span>" +
      tags +
      "</div>" +
      '<div class="habit-foot">' +
      '<div class="habit-stats"><span>Success ' + rate + "%</span><span>XP " + XP_BY_DIFFICULTY[habit.difficulty] + "</span></div>" +
      '<div class="mini-track"><span style="width:' + rate + '%;"></span></div>' +
      "</div>" +
      '<div class="habit-calendar">' + buildMiniCalendar(habit) + "</div>" +
      "</li>"
    );
  }

  function renderList() {
    var list = state.elements.habitList;
    if (!list) {
      return;
    }

    applyFilters();
    list.innerHTML = state.filteredHabits.map(buildHabitItem).join("");

    if (state.elements.emptyState) {
      if (state.filteredHabits.length) {
        state.elements.emptyState.hidden = true;
      } else {
        state.elements.emptyState.hidden = false;
        state.elements.emptyState.textContent = state.store.habits.length
          ? "No habits match the current search or filters."
          : "No habits yet. Add your first habit to begin.";
      }
    }

    state.lastCompletedAnimationId = "";
  }

  function renderBundleOptions() {
    var container = state.elements.bundleHabitOptions;
    if (!container) {
      return;
    }

    if (!state.store.habits.length) {
      container.innerHTML = '<div class="empty-state compact">Add habits first to build a routine.</div>';
      return;
    }

    container.innerHTML = state.store.habits.map(function (habit) {
      return (
        '<label class="bundle-option">' +
        '<input type="checkbox" value="' + habit.id + '" />' +
        "<span>" + escapeHtml(habit.name) + " <small>(" + habit.category + ")</small></span>" +
        "</label>"
      );
    }).join("");
  }

  function renderBundles() {
    var list = state.elements.bundleList;
    var empty = state.elements.bundleEmptyState;

    if (!list) {
      return;
    }

    if (!state.store.bundles.length) {
      list.innerHTML = "";
      if (empty) {
        empty.hidden = false;
      }
      return;
    }

    if (empty) {
      empty.hidden = true;
    }

    list.innerHTML = state.store.bundles.map(function (bundle) {
      var habits = bundle.habitIds.map(findHabit).filter(Boolean);
      var completed = habits.filter(isCompletedToday).length;
      var names = habits.map(function (habit) {
        return habit.name;
      }).join(", ");

      return (
        '<article class="bundle-card" data-id="' + bundle.id + '" style="--bundle-color:' + COLOR_MAP[bundle.color] + ';">' +
        '<div class="bundle-card-head">' +
        "<div><h4>" + escapeHtml(bundle.name) + "</h4><p>" + completed + "/" + habits.length + " completed today</p></div>" +
        '<div class="bundle-actions">' +
        '<button type="button" class="habit-action-btn complete" data-action="complete-bundle">Complete All</button>' +
        '<button type="button" class="habit-action-btn delete" data-action="delete-bundle">Delete</button>' +
        "</div>" +
        "</div>" +
        '<p class="bundle-meta">' + escapeHtml(names || "No habits selected") + "</p>" +
        "</article>"
      );
    }).join("");
  }

  function renderMoodButtons() {
    var container = state.elements.moodButtons;
    var summary = state.elements.todayMoodSummary;
    var history = state.elements.moodHistoryList;
    var feedback = state.elements.moodFeedbackBanner;
    var todayMood = getMoodOption(state.store.moodLog[getToday()]);
    var moodInsight = buildMoodInsights(getCompletionMap())[0];

    if (container) {
      container.innerHTML = MOODS.map(function (mood) {
        return (
          '<button type="button" class="mood-btn' +
          (todayMood && todayMood.id === mood.id ? " is-active" : "") +
          '" data-mood="' +
          mood.id +
          '">' +
          "<strong>" + mood.emoji + "</strong>" +
          "<span>" + mood.label + "</span>" +
          "</button>"
        );
      }).join("");
    }

    if (summary) {
      summary.textContent = todayMood
        ? "Today's mood is " + todayMood.label + ". Keep logging to unlock stronger correlations."
        : "No mood logged for today yet.";
    }

    if (history) {
      history.innerHTML = getLastNDates(5).reverse().map(function (date) {
        var mood = getMoodOption(state.store.moodLog[date]);

        return (
          '<li class="mood-history-item' + (date === getToday() ? " is-today" : "") + '">' +
          '<span class="mood-history-date">' + shortDateLabel(date) + "</span>" +
          '<strong class="mood-history-value">' + (mood ? mood.emoji + " " + mood.label : "Not logged") + "</strong>" +
          "</li>"
        );
      }).join("");
    }

    if (feedback) {
      feedback.className = "mood-feedback" + (todayMood ? " is-active" : "");
      feedback.textContent = todayMood
        ? "Mood focus: " + todayMood.label + ". " + (moodInsight || "Keep logging to strengthen your patterns.")
        : "Choose today's mood to reveal stronger focus and wellbeing patterns.";
    }
  }

  function renderFocusLists() {
    var focusHabitsEl = state.elements.focusHabitList;
    if (focusHabitsEl) {
      focusHabitsEl.classList.add('is-loading');
    }

    // Simulate brief async render for smoothness
    requestAnimationFrame(function() {
      var habits = state.store.habits.slice().sort(function (left, right) {
        return Number(isCompletedToday(left)) - Number(isCompletedToday(right));
      });
      var preview = state.elements.focusPreviewList;
      var previewCount = state.elements.focusReadyCount;
      var focusList = state.elements.focusHabitList;
      var focusEmpty = state.elements.focusEmptyState;
      var pendingCount = habits.filter(function (habit) {
        return !isCompletedToday(habit);
      }).length;

      if (preview) {
        preview.innerHTML = habits.slice(0, 4).map(function (habit) {
          return (
            '<li class="focus-preview-item">' +
            "<div><strong>" + escapeHtml(habit.name) + "</strong><span>" + habit.category + " \u2022 " + capitalize(habit.timeOfDay) + "</span></div>" +
            "<span>" + (isCompletedToday(habit) ? "Done" : "Ready") + "</span>" +
            "</li>"
          );
        }).join("") || '<li class="empty-state compact">No habits available yet.</li>';
      }

      if (previewCount) {
        previewCount.textContent = pendingCount + (pendingCount === 1 ? " habit ready" : " habits ready");
      }

      if (focusList) {
        focusList.innerHTML = habits.map(function (habit) {
          return (
            '<li class="focus-habit-item' + (isCompletedToday(habit) ? " is-complete" : "") + '" data-id="' + habit.id + '">' +
            '<div class="focus-habit-main"><strong>' + escapeHtml(habit.name) + "</strong><span>" + habit.category + " \u2022 " + capitalize(habit.timeOfDay) + "</span></div>" +
            '<button type="button" class="habit-action-btn complete" data-action="focus-complete">' + (isCompletedToday(habit) ? "Done" : "Complete") + "</button>" +
            "</li>"
          );
        }).join("");
        focusList.classList.remove('is-loading');
      }

      if (focusEmpty) {
        focusEmpty.hidden = pendingCount > 0;
      }
    });
  }

  function emitStats() {
    state.callbacks.onStatsChange(getStats());
  }

  function renderAll() {
    renderList();
    renderBundleOptions();
    renderBundles();
    renderMoodButtons();
    renderFocusLists();
    emitStats();
  }

  function awardXp(amount) {
    var before = getLevelData(state.store.gamification.xp);
    state.store.gamification.xp += amount;
    var after = getLevelData(state.store.gamification.xp);

    return {
      levelUp: after.level > before.level,
      level: after.level
    };
  }

  function completeHabitRecord(habit) {
    var today = getToday();
    if (!habit || isCompletedOnDate(habit, today)) {
      return null;
    }

    habit.completedDates.push(today);
    habit.completedDates = uniqueSortedDates(habit.completedDates);
    habit.streak = calculateCurrentStreak(habit.completedDates);
    habit.longestStreak = Math.max(habit.longestStreak, calculateLongestStreak(habit.completedDates));

    var xpAwarded = XP_BY_DIFFICULTY[habit.difficulty] || XP_BY_DIFFICULTY.medium;
    var levelUpdate = awardXp(xpAwarded);

    return {
      habit: habit,
      xpAwarded: xpAwarded,
      levelUp: levelUpdate.levelUp,
      level: levelUpdate.level
    };
  }

  function upsertHabit(payload) {
    var name = (payload.name || "").trim();
    var habit;

    if (!name) {
      state.callbacks.onToast("Enter a habit name.", "error");
      return false;
    }

    if (payload.id) {
      habit = findHabit(payload.id);
      if (!habit) {
        return false;
      }

      habit.name = name;
      habit.category = CATEGORY_OPTIONS.indexOf(payload.category) >= 0 ? payload.category : "Work";
      habit.color = COLOR_MAP[payload.color] ? payload.color : "blue";
      habit.timeOfDay = TIME_OPTIONS.indexOf(payload.timeOfDay) >= 0 ? payload.timeOfDay : "anytime";
      habit.difficulty = DIFFICULTY_OPTIONS.indexOf(payload.difficulty) >= 0 ? payload.difficulty : "medium";
      habit.tags = normalizeTags(payload.tags);
      habit.notes = (payload.notes || "").trim();

      saveStore();
      renderAll();
      state.callbacks.onToast("Habit updated.", "success");
      return true;
    }

    state.store.habits.unshift({
      id: createId("habit"),
      name: name,
      category: CATEGORY_OPTIONS.indexOf(payload.category) >= 0 ? payload.category : "Work",
      color: COLOR_MAP[payload.color] ? payload.color : "blue",
      timeOfDay: TIME_OPTIONS.indexOf(payload.timeOfDay) >= 0 ? payload.timeOfDay : "anytime",
      difficulty: DIFFICULTY_OPTIONS.indexOf(payload.difficulty) >= 0 ? payload.difficulty : "medium",
      tags: normalizeTags(payload.tags),
      notes: (payload.notes || "").trim(),
      createdAt: new Date().toISOString(),
      completedDates: [],
      streak: 0,
      longestStreak: 0
    });

    saveStore();
    renderAll();
    state.callbacks.onToast("Habit added.", "success");
    return true;
  }

  function setMood(moodId) {
    if (!getMoodOption(moodId)) {
      return;
    }

    state.store.moodLog[getToday()] = moodId;
    saveStore();
    renderMoodButtons();
    emitStats();
    state.callbacks.onToast("Mood logged.", "success");
  }

  function createBundle(payload) {
    var name = (payload.name || "").trim();
    var habitIds = uniqueStrings(payload.habitIds);

    if (!name) {
      state.callbacks.onToast("Name your routine.", "error");
      return false;
    }

    if (!habitIds.length) {
      state.callbacks.onToast("Choose at least one habit for the routine.", "error");
      return false;
    }

    state.store.bundles.unshift({
      id: createId("bundle"),
      name: name,
      color: COLOR_MAP[payload.color] ? payload.color : "teal",
      habitIds: habitIds,
      createdAt: new Date().toISOString()
    });

    saveStore();
    renderAll();
    state.callbacks.onToast("Routine created.", "success");
    return true;
  }

  function deleteBundle(bundleId) {
    state.store.bundles = state.store.bundles.filter(function (bundle) {
      return bundle.id !== bundleId;
    });

    saveStore();
    renderAll();
    state.callbacks.onToast("Routine deleted.", "success");
  }

  function completeHabit(habitId, fromFocus) {
    var result = completeHabitRecord(findHabit(habitId));
    if (!result) {
      state.callbacks.onToast("Habit already completed for today.", "info");
      return false;
    }

    state.lastCompletedAnimationId = result.habit.id;
    saveStore();
    renderAll();

    state.callbacks.onProgress({
      kind: fromFocus ? "focus" : "habit",
      habitName: result.habit.name,
      streak: result.habit.streak,
      xpAwarded: result.xpAwarded,
      level: result.level,
      levelUp: result.levelUp,
      stats: getStats()
    });

    return true;
  }

  function completeBundle(bundleId) {
    var bundle = findBundle(bundleId);
    var completed = 0;
    var xpAwarded = 0;
    var levelUp = false;
    var level = getLevelData(state.store.gamification.xp).level;

    if (!bundle) {
      return;
    }

    bundle.habitIds.forEach(function (habitId) {
      var result = completeHabitRecord(findHabit(habitId));
      if (!result) {
        return;
      }

      completed += 1;
      xpAwarded += result.xpAwarded;
      levelUp = levelUp || result.levelUp;
      level = result.level;
    });

    if (!completed) {
      state.callbacks.onToast("All habits in this routine are already done today.", "info");
      return;
    }

    saveStore();
    renderAll();
    state.callbacks.onToast("Routine completed. +" + xpAwarded + " XP.", "success");

    state.callbacks.onProgress({
      kind: "bundle",
      bundleName: bundle.name,
      xpAwarded: xpAwarded,
      completedCount: completed,
      level: level,
      levelUp: levelUp,
      stats: getStats()
    });
  }

  function requestDelete(habitId) {
    var habit = findHabit(habitId);
    if (!habit) {
      return;
    }

    state.pendingDeleteHabitId = habitId;
    state.callbacks.onDeleteRequested(habit);
  }

  function confirmDelete() {
    if (!state.pendingDeleteHabitId) {
      return false;
    }

    state.store.habits = state.store.habits.filter(function (habit) {
      return habit.id !== state.pendingDeleteHabitId;
    });

    state.store.bundles = state.store.bundles.map(function (bundle) {
      bundle.habitIds = bundle.habitIds.filter(function (habitId) {
        return habitId !== state.pendingDeleteHabitId;
      });
      return bundle;
    }).filter(function (bundle) {
      return bundle.habitIds.length > 0;
    });

    state.pendingDeleteHabitId = "";
    saveStore();
    renderAll();
    state.callbacks.onToast("Habit deleted.", "success");
    return true;
  }

  function cancelDelete() {
    state.pendingDeleteHabitId = "";
  }

  function reorderHabits(draggedId, targetId) {
    if (!draggedId || !targetId || draggedId === targetId) {
      return;
    }

    if (state.searchTerm.trim() || state.categoryFilter !== "all" || state.statusFilter !== "all") {
      state.callbacks.onToast("Clear search and filters before reordering.", "info");
      return;
    }

    var fromIndex = state.store.habits.findIndex(function (habit) {
      return habit.id === draggedId;
    });
    var toIndex = state.store.habits.findIndex(function (habit) {
      return habit.id === targetId;
    });

    if (fromIndex < 0 || toIndex < 0 || fromIndex === toIndex) {
      return;
    }

    var moved = state.store.habits.splice(fromIndex, 1)[0];
    state.store.habits.splice(toIndex, 0, moved);
    saveStore();
    renderAll();
  }

  function setSearchTerm(value) {
    state.searchTerm = value || "";
    renderList();
  }

  function setCategoryFilter(value) {
    state.categoryFilter = value || "all";
    renderList();
  }

  function setStatusFilter(value) {
    state.statusFilter = value || "all";
    renderList();
  }

  function exportData() {
    return JSON.parse(JSON.stringify({
      version: state.store.version,
      exportedAt: new Date().toISOString(),
      habits: state.store.habits,
      bundles: state.store.bundles,
      moodLog: state.store.moodLog,
      gamification: state.store.gamification,
      focusSessions: state.store.focusSessions
    }));
  }

  function importData(input) {
    var parsed = typeof input === "string" ? safeParse(input, null) : input;
    if (!parsed) {
      throw new Error("Invalid JSON format.");
    }

    state.store = normalizeStore(parsed);
    state.pendingDeleteHabitId = "";
    saveStore();
    renderAll();
    state.callbacks.onToast("Habit system imported.", "success");
  }

  function recordFocusSession(minutes) {
    state.store.focusSessions.unshift({
      minutes: Math.max(1, Number(minutes) || 25),
      completedAt: new Date().toISOString()
    });
    saveStore();
    emitStats();
  }

  function onHabitListClick(event) {
    var button = event.target.closest("[data-action]");
    var item = event.target.closest(".habit-item");

    if (!button || !item) {
      return;
    }

    var action = button.dataset.action;
    var habitId = item.dataset.id;

    if (action === "complete") {
      completeHabit(habitId, false);
    } else if (action === "edit") {
      state.callbacks.onEditRequested(JSON.parse(JSON.stringify(findHabit(habitId))));
    } else if (action === "delete") {
      requestDelete(habitId);
    }
  }

  function onBundleListClick(event) {
    var button = event.target.closest("[data-action]");
    var card = event.target.closest(".bundle-card");

    if (!button || !card) {
      return;
    }

    if (button.dataset.action === "complete-bundle") {
      completeBundle(card.dataset.id);
    } else if (button.dataset.action === "delete-bundle") {
      deleteBundle(card.dataset.id);
    }
  }

  function onMoodClick(event) {
    var button = event.target.closest("[data-mood]");
    if (button) {
      setMood(button.dataset.mood);
    }
  }

  function onFocusClick(event) {
    var button = event.target.closest("[data-action='focus-complete']");
    var item = event.target.closest(".focus-habit-item");
    if (button && item) {
      completeHabit(item.dataset.id, true);
    }
  }

  function onDragStart(event) {
    var item = event.target.closest(".habit-item");
    if (!item) {
      return;
    }

    state.draggedHabitId = item.dataset.id;
    event.dataTransfer.effectAllowed = "move";
  }

  function onDragOver(event) {
    var item = event.target.closest(".habit-item");
    if (!item) {
      return;
    }

    event.preventDefault();
    item.classList.add("drag-over");
  }

  function onDragLeave(event) {
    var item = event.target.closest(".habit-item");
    if (item) {
      item.classList.remove("drag-over");
    }
  }

  function onDrop(event) {
    event.preventDefault();
    var item = event.target.closest(".habit-item");
    if (!item) {
      return;
    }

    item.classList.remove("drag-over");
    reorderHabits(state.draggedHabitId, item.dataset.id);
    state.draggedHabitId = "";
  }

  function clearDragState() {
    state.draggedHabitId = "";
    if (state.elements.habitList) {
      state.elements.habitList.querySelectorAll(".drag-over").forEach(function (element) {
        element.classList.remove("drag-over");
      });
    }
  }

  function bindEvents() {
    if (state.elements.habitList) {
      state.elements.habitList.addEventListener("click", onHabitListClick);
      state.elements.habitList.addEventListener("dragstart", onDragStart);
      state.elements.habitList.addEventListener("dragover", onDragOver);
      state.elements.habitList.addEventListener("dragleave", onDragLeave);
      state.elements.habitList.addEventListener("drop", onDrop);
      state.elements.habitList.addEventListener("dragend", clearDragState);
    }

    if (state.elements.bundleList) {
      state.elements.bundleList.addEventListener("click", onBundleListClick);
    }

    if (state.elements.moodButtons) {
      state.elements.moodButtons.addEventListener("click", onMoodClick);
    }

    if (state.elements.focusHabitList) {
      state.elements.focusHabitList.addEventListener("click", onFocusClick);
    }
  }

  function init(config) {
    state.email = config.email || "";
    state.elements = config.elements || {};
    state.callbacks.onToast = typeof config.onToast === "function" ? config.onToast : state.callbacks.onToast;
    state.callbacks.onStatsChange = typeof config.onStatsChange === "function" ? config.onStatsChange : state.callbacks.onStatsChange;
    state.callbacks.onDeleteRequested = typeof config.onDeleteRequested === "function" ? config.onDeleteRequested : state.callbacks.onDeleteRequested;
    state.callbacks.onProgress = typeof config.onProgress === "function" ? config.onProgress : state.callbacks.onProgress;
    state.callbacks.onEditRequested = typeof config.onEditRequested === "function" ? config.onEditRequested : state.callbacks.onEditRequested;

    loadStore();
    bindEvents();
    renderAll();
  }

  window.HabitsModule = {
    init: init,
    upsertHabit: upsertHabit,
    setMood: setMood,
    createBundle: createBundle,
    setSearchTerm: setSearchTerm,
    setCategoryFilter: setCategoryFilter,
    setStatusFilter: setStatusFilter,
    confirmDelete: confirmDelete,
    cancelDelete: cancelDelete,
    importData: importData,
    exportData: exportData,
    getStats: getStats,
    recordFocusSession: recordFocusSession,
    getHabit: function (id) {
      var habit = findHabit(id);
      return habit ? JSON.parse(JSON.stringify(habit)) : null;
    },
    getHabits: function () {
      return JSON.parse(JSON.stringify(state.store.habits));
    }
  };
})();
