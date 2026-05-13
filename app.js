const state = {
  selectedTopic: null,
  selectedStatsTopic: null,
  selectedQuestionId: null,
  answered: false,
  reviewMode: false,
  progress: loadProgress()
};

const els = {
  answeredCount: document.getElementById("answeredCount"),
  totalCount: document.getElementById("totalCount"),
  allModeButton: document.getElementById("allModeButton"),
  reviewModeButton: document.getElementById("reviewModeButton"),
  topicSearch: document.getElementById("topicSearch"),
  topicList: document.getElementById("topicList"),
  currentTopicLabel: document.getElementById("currentTopicLabel"),
  questionTitle: document.getElementById("questionTitle"),
  shuffleButton: document.getElementById("shuffleButton"),
  resetButton: document.getElementById("resetButton"),
  questionIndex: document.getElementById("questionIndex"),
  questionDifficulty: document.getElementById("questionDifficulty"),
  reviewPriority: document.getElementById("reviewPriority"),
  questionText: document.getElementById("questionText"),
  answerInput: document.getElementById("answerInput"),
  checkButton: document.getElementById("checkButton"),
  markCorrectButton: document.getElementById("markCorrectButton"),
  markWrongButton: document.getElementById("markWrongButton"),
  nextButton: document.getElementById("nextButton"),
  explanationPanel: document.getElementById("explanationPanel"),
  resultLine: document.getElementById("resultLine"),
  correctAnswer: document.getElementById("correctAnswer"),
  bookkeepingPoint: document.getElementById("bookkeepingPoint"),
  theoryPoint: document.getElementById("theoryPoint"),
  standardPoint: document.getElementById("standardPoint"),
  overallStats: document.getElementById("overallStats"),
  weakTopicSummary: document.getElementById("weakTopicSummary"),
  topicStatsList: document.getElementById("topicStatsList"),
  subTopicStatsPanel: document.getElementById("subTopicStatsPanel"),
  subTopicStatsTitle: document.getElementById("subTopicStatsTitle"),
  subTopicStatsList: document.getElementById("subTopicStatsList"),
  dailyTodayStats: document.getElementById("dailyTodayStats"),
  learningSummary: document.getElementById("learningSummary"),
  recentDailyStats: document.getElementById("recentDailyStats"),
  theorySearch: document.getElementById("theorySearch"),
  theoryCardsList: document.getElementById("theoryCardsList"),
  questionQualitySummary: document.getElementById("questionQualitySummary"),
  qualityStatusSummary: document.getElementById("qualityStatusSummary"),
  topicQualitySummary: document.getElementById("topicQualitySummary")
};

const topics = [...new Set(questions.map((question) => question.topic))]
  .sort((a, b) => {
    const left = topicOrder.includes(a) ? topicOrder.indexOf(a) : topicOrder.length;
    const right = topicOrder.includes(b) ? topicOrder.indexOf(b) : topicOrder.length;
    return left - right || a.localeCompare(b, "ja");
  });

function getVisibleQuestions() {
  const visible = questions.filter((question) => {
    if (state.reviewMode && state.progress[question.id]?.correct !== false) return false;
    return !state.selectedTopic || question.topic === state.selectedTopic;
  });
  return state.reviewMode ? buildReviewQuestions(visible) : visible;
}

function getCurrentQuestion() {
  return questions.find((question) => question.id === state.selectedQuestionId) || null;
}

function buildQuestionAttemptHistory(entries = getAttemptsEntries()) {
  const historyByQuestion = new Map();
  entries.forEach((attempt) => {
    if (!historyByQuestion.has(attempt.questionId)) historyByQuestion.set(attempt.questionId, []);
    historyByQuestion.get(attempt.questionId).push(attempt);
  });
  historyByQuestion.forEach((history) => {
    history.sort((a, b) => b.answeredAt - a.answeredAt);
  });
  return historyByQuestion;
}

function getConsecutiveWrongCount(questionId, historyByQuestion = buildQuestionAttemptHistory()) {
  const history = historyByQuestion.get(questionId) || [];
  let wrongCount = 0;
  for (const attempt of history) {
    if (attempt.correct !== false) break;
    wrongCount += 1;
  }
  return wrongCount;
}

function getLastAttemptStatus(questionId, historyByQuestion = buildQuestionAttemptHistory()) {
  const [latestAttempt] = historyByQuestion.get(questionId) || [];
  if (!latestAttempt) return null;
  return {
    correct: latestAttempt.correct,
    answeredAt: latestAttempt.answeredAt
  };
}

function getReviewStatus(question, attemptStats = buildQuestionAttemptStats()) {
  return getReviewPriority(question, attemptStats);
}

function buildQuestionAttemptStats() {
  const statsByQuestion = new Map();
  const entries = getAttemptsEntries();
  const historyByQuestion = buildQuestionAttemptHistory(entries);
  entries.forEach((attempt) => {
    if (!statsByQuestion.has(attempt.questionId)) {
      statsByQuestion.set(attempt.questionId, {
        questionId: attempt.questionId,
        attemptCount: 0,
        correctAttemptCount: 0,
        wrongAttemptCount: 0,
        consecutiveWrongCount: 0,
        lastAnsweredAt: null,
        lastCorrect: null
      });
    }
    const stats = statsByQuestion.get(attempt.questionId);
    stats.attemptCount += 1;
    if (attempt.correct === true) stats.correctAttemptCount += 1;
    if (attempt.correct === false) stats.wrongAttemptCount += 1;
    if (!stats.lastAnsweredAt || attempt.answeredAt > stats.lastAnsweredAt) {
      stats.lastAnsweredAt = attempt.answeredAt;
      stats.lastCorrect = attempt.correct;
    }
  });
  statsByQuestion.forEach((stats, questionId) => {
    const lastAttempt = getLastAttemptStatus(questionId, historyByQuestion);
    stats.consecutiveWrongCount = getConsecutiveWrongCount(questionId, historyByQuestion);
    if (lastAttempt) {
      stats.lastAnsweredAt = lastAttempt.answeredAt;
      stats.lastCorrect = lastAttempt.correct;
    }
  });
  return statsByQuestion;
}

function getReviewPriority(question, attemptStats = buildQuestionAttemptStats()) {
  const stats = attemptStats.get(question.id) || {
    attemptCount: 0,
    correctAttemptCount: 0,
    wrongAttemptCount: 0,
    consecutiveWrongCount: 0,
    lastAnsweredAt: null,
    lastCorrect: null
  };
  let recentWrongBonus = 0;
  if (stats.lastAnsweredAt && stats.lastCorrect === false) {
    const elapsedDays = (Date.now() - stats.lastAnsweredAt.getTime()) / 86400000;
    if (elapsedDays <= 3) recentWrongBonus = 20;
    else if (elapsedDays <= 7) recentWrongBonus = 10;
  }
  const consecutiveWrongBonus = stats.consecutiveWrongCount * 15;
  const priorityScore = stats.wrongAttemptCount * 10 + recentWrongBonus + consecutiveWrongBonus;
  const label = priorityScore >= 50 || stats.consecutiveWrongCount >= 3 ? "最優先" : priorityScore >= 20 ? "優先" : "通常";
  return {
    ...stats,
    priorityScore,
    recentWrongBonus,
    consecutiveWrongBonus,
    label
  };
}

function buildReviewQuestions(sourceQuestions = questions) {
  const attemptStats = buildQuestionAttemptStats();
  return [...sourceQuestions]
    .filter((question) => state.progress[question.id]?.correct === false)
    .sort((a, b) => {
      const left = getReviewPriority(a, attemptStats);
      const right = getReviewPriority(b, attemptStats);
      return right.priorityScore - left.priorityScore || topics.indexOf(a.topic) - topics.indexOf(b.topic);
    });
}

function renderTopics() {
  const keyword = els.topicSearch.value.trim();
  const source = state.reviewMode
    ? [...new Set(questions.filter((item) => state.progress[item.id]?.correct === false).map((item) => item.topic))]
    : topics;

  els.topicList.innerHTML = "";
  source
    .sort((a, b) => topics.indexOf(a) - topics.indexOf(b))
    .filter((topic) => topic.includes(keyword))
    .forEach((topic) => {
      const total = questions.filter((item) => item.topic === topic).length;
      const wrong = questions.filter((item) => item.topic === topic && state.progress[item.id]?.correct === false).length;
      const answered = questions.filter((item) => item.topic === topic && state.progress[item.id]).length;
      const button = document.createElement("button");
      button.type = "button";
      button.className = `topic-button${state.selectedTopic === topic ? " is-selected" : ""}`;
      button.innerHTML = `<strong>${topic}</strong><span>${answered}/${total} 回答済み・復習 ${wrong}</span>`;
      button.addEventListener("click", () => {
        state.selectedTopic = topic;
        state.selectedStatsTopic = topic;
        selectFirstQuestion();
      });
      els.topicList.appendChild(button);
    });

  if (!els.topicList.children.length) {
    const empty = document.createElement("p");
    empty.className = "eyebrow";
    empty.textContent = state.reviewMode ? "復習対象はまだありません" : "該当する論点がありません";
    els.topicList.appendChild(empty);
  }
}

function renderProgress() {
  els.totalCount.textContent = questions.length;
  els.answeredCount.textContent = Object.keys(state.progress).length;
}

function getProgressEntries() {
  return Object.entries(state.progress).map(([questionId, progress]) => {
    const question = questions.find((item) => item.id === questionId);
    return {
      questionId,
      ...progress,
      topic: progress.topic || question?.topic || "不明な問題",
      subTopic: progress.subTopic || question?.subTopic || "",
      difficulty: progress.difficulty || question?.difficulty || "",
      questionType: progress.questionType || question?.questionType || ""
    };
  });
}

function toAccuracyRate(correctCount, answeredCount) {
  if (!answeredCount) return 0;
  return Math.round((correctCount / answeredCount) * 100);
}

function getWeaknessStatus(stats) {
  if (stats.answeredCount === 0) {
    return {
      label: "未着手",
      className: "is-data-low",
      score: null
    };
  }
  if (stats.answeredCount < 3) {
    return {
      label: "要データ",
      className: "is-data-low",
      score: null
    };
  }

  const weaknessScore = Math.min(100, 100 - stats.accuracyRate + Math.min(stats.wrongCount, 5) * 4);
  if (stats.accuracyRate < 60) {
    return {
      label: "苦手",
      className: "is-low",
      score: weaknessScore
    };
  }
  if (stats.accuracyRate < 80) {
    return {
      label: "普通",
      className: "is-mid",
      score: weaknessScore
    };
  }
  return {
    label: "得意",
    className: "is-high",
    score: weaknessScore
  };
}

function toTimestamp(value) {
  if (!value) return 0;
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? 0 : time;
}

function formatLastAnsweredAt(value) {
  const time = toTimestamp(value);
  if (!time) return "-";
  const date = new Date(time);
  return `${date.getFullYear()}/${date.getMonth() + 1}/${date.getDate()}`;
}

function getTopicSortIndex(topic) {
  const index = topics.indexOf(topic);
  return index === -1 ? Number.MAX_SAFE_INTEGER : index;
}

function getReviewTopicScore(stats) {
  if (!stats.problemCount) return 0;
  const unansweredCount = Math.max(0, stats.problemCount - stats.answeredCount);
  const accuracyPenalty = stats.answeredCount ? 100 - stats.accuracyRate : 35;
  const wrongPenalty = stats.wrongCount * 12;
  const unansweredPenalty = unansweredCount * 4;
  const recentWrongPenalty = stats.recentWrongCount * 10;
  let stalePenalty = 0;
  const lastAnsweredAt = toTimestamp(stats.lastAnsweredAt);
  if (stats.answeredCount && lastAnsweredAt) {
    const elapsedDays = (Date.now() - lastAnsweredAt) / 86400000;
    if (elapsedDays >= 14) stalePenalty = 12;
    else if (elapsedDays >= 7) stalePenalty = 6;
  }
  return accuracyPenalty + wrongPenalty + unansweredPenalty + recentWrongPenalty + stalePenalty;
}

function sortStatsByTopicOrder(left, right) {
  const leftIndex = getTopicSortIndex(left.topic);
  const rightIndex = getTopicSortIndex(right.topic);
  return leftIndex - rightIndex || left.topic.localeCompare(right.topic, "ja");
}

function buildTopicStats(entries, attempts = getAttemptsEntries()) {
  const statsByTopic = new Map();
  questions.forEach((question) => {
    const topic = question.topic || "不明な問題";
    if (!statsByTopic.has(topic)) {
      statsByTopic.set(topic, {
        topic,
        problemCount: 0,
        answeredCount: 0,
        correctCount: 0,
        wrongCount: 0,
        accuracyRate: 0,
        lastAnsweredAt: "",
        recentWrongCount: 0,
        reviewPriorityScore: 0
      });
    }
    statsByTopic.get(topic).problemCount += 1;
  });

  entries.forEach((entry) => {
    const topic = entry.topic || "不明な問題";
    if (!statsByTopic.has(topic)) {
      statsByTopic.set(topic, {
        topic,
        problemCount: 0,
        answeredCount: 0,
        correctCount: 0,
        wrongCount: 0,
        accuracyRate: 0,
        lastAnsweredAt: "",
        recentWrongCount: 0,
        reviewPriorityScore: 0
      });
    }
    const stats = statsByTopic.get(topic);
    stats.answeredCount += 1;
    if (entry.correct === true) stats.correctCount += 1;
    if (entry.correct === false) stats.wrongCount += 1;
    if (toTimestamp(entry.answeredAt) > toTimestamp(stats.lastAnsweredAt)) {
      stats.lastAnsweredAt = entry.answeredAt;
    }
  });

  attempts.forEach((attempt) => {
    if (attempt.correct !== false) return;
    const question = questions.find((item) => item.id === attempt.questionId);
    const topic = attempt.topic || question?.topic || "";
    const stats = statsByTopic.get(topic);
    if (!stats) return;
    const elapsedDays = (Date.now() - attempt.answeredAt.getTime()) / 86400000;
    if (elapsedDays <= 7) stats.recentWrongCount += 1;
  });

  return [...statsByTopic.values()]
    .map((stats) => {
      const topicStats = {
        ...stats,
        accuracyRate: toAccuracyRate(stats.correctCount, stats.answeredCount)
      };
      return {
        ...topicStats,
        weaknessStatus: getWeaknessStatus(topicStats),
        reviewPriorityScore: getReviewTopicScore(topicStats)
      };
    })
    .sort(sortStatsByTopicOrder);
}

function buildSubTopicStats(topic, entries) {
  const statsBySubTopic = new Map();
  questions
    .filter((question) => question.topic === topic)
    .forEach((question) => {
      const subTopic = question.subTopic || "未設定";
      if (!statsBySubTopic.has(subTopic)) {
        statsBySubTopic.set(subTopic, {
          topic,
          subTopic,
          problemCount: 0,
          answeredCount: 0,
          correctCount: 0,
          wrongCount: 0,
          accuracyRate: 0
        });
      }
      statsBySubTopic.get(subTopic).problemCount += 1;
    });

  entries
    .filter((entry) => entry.topic === topic)
    .forEach((entry) => {
      const subTopic = entry.subTopic || "未設定";
      if (!statsBySubTopic.has(subTopic)) {
        statsBySubTopic.set(subTopic, {
          topic,
          subTopic,
          problemCount: 0,
          answeredCount: 0,
          correctCount: 0,
          wrongCount: 0,
          accuracyRate: 0
        });
      }
      const stats = statsBySubTopic.get(subTopic);
      stats.answeredCount += 1;
      if (entry.correct === true) stats.correctCount += 1;
      if (entry.correct === false) stats.wrongCount += 1;
    });

  return [...statsBySubTopic.values()]
    .map((stats) => {
      const subTopicStats = {
        ...stats,
        accuracyRate: toAccuracyRate(stats.correctCount, stats.answeredCount)
      };
      return {
        ...subTopicStats,
        weaknessStatus: getWeaknessStatus(subTopicStats)
      };
    })
    .sort((a, b) => b.wrongCount - a.wrongCount || b.problemCount - a.problemCount || a.subTopic.localeCompare(b.subTopic, "ja"));
}

function buildStats() {
  const entries = getProgressEntries();
  const attempts = getAttemptsEntries();
  const answeredCount = entries.length;
  const correctCount = entries.filter((entry) => entry.correct === true).length;
  const wrongCount = entries.filter((entry) => entry.correct === false).length;
  const topicStats = buildTopicStats(entries, attempts);
  const selectedTopic =
    state.selectedStatsTopic && topicStats.some((stats) => stats.topic === state.selectedStatsTopic)
      ? state.selectedStatsTopic
      : state.selectedTopic && topicStats.some((stats) => stats.topic === state.selectedTopic)
        ? state.selectedTopic
        : topicStats[0]?.topic || "";

  state.selectedStatsTopic = selectedTopic || null;

  const weakTopics = topicStats
    .filter((stats) => stats.weaknessStatus.label === "苦手")
    .sort((a, b) => a.accuracyRate - b.accuracyRate || b.wrongCount - a.wrongCount)
    .slice(0, 5);
  const unstartedTopics = topicStats.filter((stats) => stats.answeredCount === 0);
  const reviewPriorityTopics = topicStats
    .filter((stats) => stats.reviewPriorityScore > 0)
    .sort((a, b) => b.reviewPriorityScore - a.reviewPriorityScore || sortStatsByTopicOrder(a, b))
    .slice(0, 5);

  return {
    problemCount: questions.length,
    answeredCount,
    correctCount,
    wrongCount,
    accuracyRate: toAccuracyRate(correctCount, answeredCount),
    topicStats,
    selectedTopic,
    subTopicStats: selectedTopic ? buildSubTopicStats(selectedTopic, entries) : [],
    weakTopics,
    unstartedTopics,
    reviewPriorityTopics
  };
}

function renderTopicInsightList(items, emptyText, formatter) {
  if (!items.length) return `<p class="stats-empty">${emptyText}</p>`;
  return `<ol>${items.map((item) => `<li>${formatter(item)}</li>`).join("")}</ol>`;
}

function renderWeakTopicSummary(stats) {
  if (!els.weakTopicSummary) return;
  els.weakTopicSummary.innerHTML = "";
  const cards = [
    {
      title: "苦手論点トップ5",
      body: renderTopicInsightList(
        stats.weakTopics,
        "今のところ苦手判定の論点はありません。",
        (item) => `<strong>${item.topic}</strong><span>正答率 ${item.accuracyRate}%・不正解 ${item.wrongCount}問</span>`
      )
    },
    {
      title: "未着手論点",
      body: renderTopicInsightList(
        stats.unstartedTopics.slice(0, 8),
        "未着手論点はありません。",
        (item) => `<strong>${item.topic}</strong><span>${item.problemCount}問</span>`
      )
    },
    {
      title: "復習優先論点",
      body: renderTopicInsightList(
        stats.reviewPriorityTopics,
        "復習優先の論点はまだありません。",
        (item) => `<strong>${item.topic}</strong><span>正答率 ${item.accuracyRate}%・最終 ${formatLastAnsweredAt(item.lastAnsweredAt)}</span>`
      )
    }
  ];

  cards.forEach((card) => {
    const item = document.createElement("article");
    item.className = "weak-topic-card";
    item.innerHTML = `<h3>${card.title}</h3>${card.body}`;
    els.weakTopicSummary.appendChild(item);
  });
}

function renderSubTopicStats(stats) {
  if (!els.subTopicStatsPanel || !els.subTopicStatsList || !els.subTopicStatsTitle) return;
  els.subTopicStatsTitle.textContent = stats.selectedTopic ? `${stats.selectedTopic}の細論点別成績` : "細論点別成績";
  els.subTopicStatsList.innerHTML = "";
  if (!stats.subTopicStats.length) {
    const empty = document.createElement("p");
    empty.className = "stats-empty";
    empty.textContent = "論点を選ぶと細論点別成績が表示されます。";
    els.subTopicStatsList.appendChild(empty);
    return;
  }

  stats.subTopicStats.forEach((subTopicStats) => {
    const item = document.createElement("article");
    item.className = `subtopic-stat ${subTopicStats.weaknessStatus.className}`;
    item.innerHTML = `
      <div class="subtopic-stat-title">
        <strong>${subTopicStats.subTopic}</strong>
        <span class="weakness-label">判定: ${subTopicStats.weaknessStatus.label}</span>
      </div>
      <div class="subtopic-stat-numbers">
        <span>問題 ${subTopicStats.problemCount}問</span>
        <span>回答 ${subTopicStats.answeredCount}問</span>
        <span>正解 ${subTopicStats.correctCount}問</span>
        <span>正答率 ${subTopicStats.accuracyRate}%</span>
      </div>
    `;
    els.subTopicStatsList.appendChild(item);
  });
}

function renderStats() {
  const stats = buildStats();
  els.overallStats.innerHTML = "";
  [
    ["総問題数", `${stats.problemCount}問`],
    ["全体回答数", `${stats.answeredCount}問`],
    ["全体正解数", `${stats.correctCount}問`],
    ["全体正答率", `${stats.accuracyRate}%`],
    ["復習対象数", `${stats.wrongCount}問`]
  ].forEach(([label, value]) => {
    const item = document.createElement("div");
    item.className = "stat-summary";
    item.innerHTML = `<span>${label}</span><strong>${value}</strong>`;
    els.overallStats.appendChild(item);
  });

  renderWeakTopicSummary(stats);

  els.topicStatsList.innerHTML = "";
  if (!stats.topicStats.length) {
    const empty = document.createElement("p");
    empty.className = "stats-empty";
    empty.textContent = "問題データがありません。";
    els.topicStatsList.appendChild(empty);
    renderSubTopicStats(stats);
    return;
  }

  stats.topicStats.forEach((topicStats) => {
    const item = document.createElement("article");
    item.className = `topic-stat ${topicStats.weaknessStatus.className}${stats.selectedTopic === topicStats.topic ? " is-selected" : ""}`;
    item.tabIndex = 0;
    item.setAttribute("role", "button");
    item.setAttribute("aria-label", `${topicStats.topic}の細論点別成績を表示`);
    item.innerHTML = `
      <div class="topic-stat-main">
        <strong>${topicStats.topic}</strong>
        <span>問題 ${topicStats.problemCount}問・回答 ${topicStats.answeredCount}問</span>
      </div>
      <div class="topic-stat-numbers">
        <span>正解 ${topicStats.correctCount}問</span>
        <span>不正解 ${topicStats.wrongCount}問</span>
        <span>正答率 ${topicStats.accuracyRate}%</span>
        <span>最終 ${formatLastAnsweredAt(topicStats.lastAnsweredAt)}</span>
        <span class="weakness-label">判定: ${topicStats.weaknessStatus.label}</span>
      </div>
    `;
    item.addEventListener("click", () => {
      state.selectedStatsTopic = topicStats.topic;
      renderStats();
    });
    item.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      state.selectedStatsTopic = topicStats.topic;
      renderStats();
    });
    els.topicStatsList.appendChild(item);
  });

  renderSubTopicStats(stats);
}

function getDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDateKey(dateKey) {
  if (!dateKey) return "-";
  const [, month, day] = dateKey.split("-");
  return `${Number(month)}/${Number(day)}`;
}

function getAttemptsEntries() {
  return loadAttempts()
    .map((attempt) => {
      const answeredAt = new Date(attempt.answeredAt);
      if (Number.isNaN(answeredAt.getTime())) return null;
      return {
        ...attempt,
        answeredAt,
        dateKey: getDateKey(answeredAt)
      };
    })
    .filter(Boolean);
}

function getDailyRecord(dailyMap, dateKey) {
  if (!dailyMap.has(dateKey)) {
    dailyMap.set(dateKey, {
      dateKey,
      answeredCount: 0,
      correctCount: 0,
      accuracyRate: 0
    });
  }
  return dailyMap.get(dateKey);
}

function buildDailyStats() {
  const entries = getAttemptsEntries();
  const dailyMap = new Map();
  let lastLearningDate = "";

  entries.forEach((entry) => {
    const record = getDailyRecord(dailyMap, entry.dateKey);
    record.answeredCount += 1;
    if (entry.correct === true) record.correctCount += 1;
    if (!lastLearningDate || entry.dateKey > lastLearningDate) lastLearningDate = entry.dateKey;
  });

  dailyMap.forEach((record) => {
    record.accuracyRate = toAccuracyRate(record.correctCount, record.answeredCount);
  });

  const todayKey = getDateKey(new Date());
  const today = dailyMap.get(todayKey) || {
    dateKey: todayKey,
    answeredCount: 0,
    correctCount: 0,
    accuracyRate: 0
  };

  return {
    entries,
    dailyMap,
    today,
    totalAttemptCount: entries.length,
    learningDays: dailyMap.size,
    lastLearningDate
  };
}

function buildRecentDailyStats(days = 7) {
  const stats = buildDailyStats();
  const recentDays = [];
  const today = new Date();

  for (let index = 0; index < days; index += 1) {
    const date = new Date(today);
    date.setDate(today.getDate() - index);
    const dateKey = getDateKey(date);
    const record = stats.dailyMap.get(dateKey) || {
      dateKey,
      answeredCount: 0,
      correctCount: 0,
      accuracyRate: 0
    };
    recentDays.push(record);
  }

  return {
    ...stats,
    recentDays
  };
}

function renderDailyStats() {
  const stats = buildRecentDailyStats();
  els.dailyTodayStats.innerHTML = "";
  [
    ["今日の回答数", `${stats.today.answeredCount}問`],
    ["今日の正解数", `${stats.today.correctCount}問`],
    ["今日の正答率", `${stats.today.accuracyRate}%`]
  ].forEach(([label, value]) => {
    const item = document.createElement("div");
    item.className = "stat-summary";
    item.innerHTML = `<span>${label}</span><strong>${value}</strong>`;
    els.dailyTodayStats.appendChild(item);
  });

  els.learningSummary.innerHTML = "";
  if (!stats.totalAttemptCount) {
    const empty = document.createElement("p");
    empty.className = "stats-empty";
    empty.textContent = "まだ学習履歴がありません。回答すると日次履歴が表示されます。";
    els.learningSummary.appendChild(empty);
  } else {
    [
      ["総回答イベント数", `${stats.totalAttemptCount}回`],
      ["学習日数", `${stats.learningDays}日`],
      ["最終学習日", stats.lastLearningDate || "-"]
    ].forEach(([label, value]) => {
      const item = document.createElement("div");
      item.className = "learning-summary-item";
      item.innerHTML = `<span>${label}</span><strong>${value}</strong>`;
      els.learningSummary.appendChild(item);
    });
  }

  els.recentDailyStats.innerHTML = "";
  stats.recentDays.forEach((record) => {
    const item = document.createElement("div");
    item.className = "recent-day";
    item.innerHTML = `
      <strong>${formatDateKey(record.dateKey)}</strong>
      <span>${record.answeredCount}問</span>
    `;
    els.recentDailyStats.appendChild(item);
  });
}

function getTheoryCardForQuestion(question) {
  return {
    id: `question-card-${question.id}`,
    cardType: "問題連動カード",
    sourceType: "question",
    questionId: question.id,
    topic: question.topic || "未設定",
    subTopic: question.subTopic || "",
    title: question.subTopic || question.topic || "問題連動カード",
    theory: question.theory || "理論ポイントは未設定です。",
    standard: question.standard || "関連基準は未設定です。",
    tags: Array.isArray(question.tags) ? question.tags : [],
    linkedQuestionIds: [question.id]
  };
}

function getIndependentTheoryCards() {
  const source = typeof theoryCards !== "undefined" && Array.isArray(theoryCards) ? theoryCards : [];
  return source.map((card) => ({
    id: card.id,
    cardType: "独立カード",
    sourceType: "independent",
    questionId: card.id,
    topic: card.topic || "未設定",
    subTopic: card.subTopic || "",
    title: card.title || card.subTopic || card.topic || "理論カード",
    theory: card.body || "理論ポイントは未設定です。",
    standard: card.standard || "関連基準は未設定です。",
    tags: Array.isArray(card.tags) ? card.tags : [],
    linkedQuestionIds: Array.isArray(card.linkedQuestionIds) ? card.linkedQuestionIds : []
  }));
}

function buildTheoryCards() {
  const keyword = els.theorySearch.value.trim().toLowerCase();
  const questionCards = questions
    .filter((question) => !state.selectedTopic || question.topic === state.selectedTopic)
    .map(getTheoryCardForQuestion);
  const independentCards = getIndependentTheoryCards()
    .filter((card) => !state.selectedTopic || card.topic === state.selectedTopic);

  return [...independentCards, ...questionCards]
    .filter((card) => {
      if (!keyword) return true;
      const searchableText = [
        card.topic,
        card.subTopic,
        card.title,
        card.theory,
        card.standard,
        card.tags.join(" "),
        card.questionId,
        card.linkedQuestionIds.join(" ")
      ].join(" ").toLowerCase();
      return searchableText.includes(keyword);
    })
    .sort((a, b) => {
      const left = topics.indexOf(a.topic);
      const right = topics.indexOf(b.topic);
      if (left !== right) return left - right;
      if (a.sourceType !== b.sourceType) return a.sourceType === "independent" ? -1 : 1;
      return a.questionId.localeCompare(b.questionId);
    });
}

function appendTheoryRow(list, label, value) {
  const row = document.createElement("div");
  const term = document.createElement("dt");
  const description = document.createElement("dd");
  term.textContent = label;
  description.textContent = value;
  row.appendChild(term);
  row.appendChild(description);
  list.appendChild(row);
}

function renderTheoryCards() {
  const cards = buildTheoryCards();
  els.theoryCardsList.innerHTML = "";
  if (!cards.length) {
    const empty = document.createElement("p");
    empty.className = "stats-empty";
    empty.textContent = "該当する理論カードがありません。";
    els.theoryCardsList.appendChild(empty);
    return;
  }

  let currentTopic = "";
  cards.forEach((card) => {
    if (card.topic !== currentTopic) {
      currentTopic = card.topic;
      const heading = document.createElement("h4");
      heading.className = "theory-topic-heading";
      heading.textContent = currentTopic;
      els.theoryCardsList.appendChild(heading);
    }

    const article = document.createElement("article");
    article.className = `theory-card ${card.sourceType === "independent" ? "is-independent" : "is-question-linked"}`;

    const title = document.createElement("div");
    title.className = "theory-card-title";
    const titleText = document.createElement("strong");
    titleText.textContent = card.title || card.subTopic || card.topic;
    const questionId = document.createElement("span");
    questionId.textContent = `${card.cardType} / ${card.questionId}`;
    title.appendChild(titleText);
    title.appendChild(questionId);

    const details = document.createElement("dl");
    details.className = "theory-card-details";
    appendTheoryRow(details, "区分", card.cardType);
    appendTheoryRow(details, "論点", card.topic);
    appendTheoryRow(details, "細論点", card.subTopic || "-");
    appendTheoryRow(details, "理論", card.theory);
    appendTheoryRow(details, "関連基準", card.standard);
    appendTheoryRow(details, "タグ", card.tags.length ? card.tags.join(" / ") : "-");
    appendTheoryRow(details, "関連問題", card.linkedQuestionIds.length ? card.linkedQuestionIds.join(" / ") : card.questionId);

    article.appendChild(title);
    article.appendChild(details);
    els.theoryCardsList.appendChild(article);
  });
}

function buildQuestionQualityStats() {
  const validQuestionTypes = ["journal", "amount", "text", "strategy"];
  const validQualityStatuses = ["reviewed", "needsReview", "draft", "legacy"];
  const statusCounts = {
    reviewed: 0,
    needsReview: 0,
    draft: 0,
    legacy: 0
  };
  const topicStats = new Map();
  let newFormatCount = 0;
  let tagsEmptyCount = 0;
  let subTopicEmptyCount = 0;
  let lastReviewedAtEmptyCount = 0;
  const tagsEmptyIds = [];
  const subTopicEmptyIds = [];
  const lastReviewedAtEmptyIds = [];
  const standardEmptyIds = [];
  const invalidQuestionTypeIds = [];
  const invalidQualityStatusIds = [];
  const lowTagIds = [];
  const shortTheoryIds = [];
  const shortBookkeepingIds = [];

  questions.forEach((question) => {
    const status = question.qualityStatus || "legacy";
    const isLegacy = status === "legacy";
    if (!statusCounts[status]) statusCounts[status] = 0;
    statusCounts[status] += 1;
    if (!isLegacy) newFormatCount += 1;
    if (!question.tags?.length) {
      tagsEmptyCount += 1;
      tagsEmptyIds.push(question.id);
    }
    if (!question.subTopic) {
      subTopicEmptyCount += 1;
      subTopicEmptyIds.push(question.id);
    }
    if (!question.lastReviewedAt) {
      lastReviewedAtEmptyCount += 1;
      lastReviewedAtEmptyIds.push(question.id);
    }
    if (!question.standard) {
      standardEmptyIds.push(question.id);
    }
    if (!validQuestionTypes.includes(question.questionType)) {
      invalidQuestionTypeIds.push(question.id);
    }
    if (!validQualityStatuses.includes(status)) {
      invalidQualityStatusIds.push(question.id);
    }
    if ((question.tags || []).length <= 1) {
      lowTagIds.push(question.id);
    }
    if (String(question.theory || "").trim().length < 20) {
      shortTheoryIds.push(question.id);
    }
    if (String(question.bookkeeping || "").trim().length < 20) {
      shortBookkeepingIds.push(question.id);
    }

    if (!topicStats.has(question.topic)) {
      topicStats.set(question.topic, {
        topic: question.topic,
        totalCount: 0,
        newFormatCount: 0,
        reviewedCount: 0,
        legacyCount: 0
      });
    }
    const topic = topicStats.get(question.topic);
    topic.totalCount += 1;
    if (isLegacy) topic.legacyCount += 1;
    else {
      topic.newFormatCount += 1;
      if (status === "reviewed") topic.reviewedCount += 1;
    }
  });

  return {
    totalCount: questions.length,
    newFormatCount,
    reviewedCount: statusCounts.reviewed || 0,
    legacyCount: statusCounts.legacy || 0,
    statusCounts,
    tagsEmptyCount,
    subTopicEmptyCount,
    lastReviewedAtEmptyCount,
    tagsEmptyIds,
    subTopicEmptyIds,
    lastReviewedAtEmptyIds,
    standardEmptyCount: standardEmptyIds.length,
    invalidQuestionTypeCount: invalidQuestionTypeIds.length,
    invalidQualityStatusCount: invalidQualityStatusIds.length,
    standardEmptyIds,
    invalidQuestionTypeIds,
    invalidQualityStatusIds,
    lowTagIds,
    shortTheoryIds,
    shortBookkeepingIds,
    topicStats: [...topicStats.values()].sort((a, b) => {
      if (b.legacyCount !== a.legacyCount) return b.legacyCount - a.legacyCount;
      const left = topics.indexOf(a.topic);
      const right = topics.indexOf(b.topic);
      if (left === -1 && right === -1) return a.topic.localeCompare(b.topic, "ja");
      if (left === -1) return 1;
      if (right === -1) return -1;
      return left - right;
    })
  };
}

function appendQualityItem(container, label, value) {
  const item = document.createElement("div");
  item.className = "quality-summary-item";
  item.innerHTML = `<span>${label}</span><strong>${value}</strong>`;
  container.appendChild(item);
}

function renderQuestionQualityStats() {
  const stats = buildQuestionQualityStats();
  els.questionQualitySummary.innerHTML = "";
  [
    ["総問題数", `${stats.totalCount}問`],
    ["reviewed", `${stats.statusCounts.reviewed}問`],
    ["legacy", `${stats.legacyCount}問`],
    ["tags未設定", `${stats.tagsEmptyCount}問`],
    ["subTopic未設定", `${stats.subTopicEmptyCount}問`],
    ["lastReviewedAt未設定", `${stats.lastReviewedAtEmptyCount}問`],
    ["standard未設定", `${stats.standardEmptyCount}問`],
    ["不正questionType", `${stats.invalidQuestionTypeCount}問`],
    ["不正qualityStatus", `${stats.invalidQualityStatusCount}問`]
  ].forEach(([label, value]) => appendQualityItem(els.questionQualitySummary, label, value));

  els.qualityStatusSummary.innerHTML = "";
  [
    ["tags未設定ID", stats.tagsEmptyIds],
    ["subTopic未設定ID", stats.subTopicEmptyIds],
    ["lastReviewedAt未設定ID", stats.lastReviewedAtEmptyIds],
    ["standard未設定ID", stats.standardEmptyIds],
    ["不正questionType ID", stats.invalidQuestionTypeIds],
    ["不正qualityStatus ID", stats.invalidQualityStatusIds],
    ["tags 1個以下ID", stats.lowTagIds],
    ["theory 20文字未満ID", stats.shortTheoryIds],
    ["bookkeeping 20文字未満ID", stats.shortBookkeepingIds]
  ].forEach(([label, ids]) => {
    const item = document.createElement("div");
    item.className = "quality-id-list";
    item.innerHTML = `<strong>${label}</strong><span>${ids.length ? ids.join(" / ") : "なし"}</span>`;
    els.qualityStatusSummary.appendChild(item);
  });

  els.topicQualitySummary.innerHTML = "";
  stats.topicStats.forEach((topic) => {
    const item = document.createElement("div");
    item.className = "topic-quality-item";
    item.innerHTML = `
      <strong>${topic.topic}</strong>
      <span>reviewed ${topic.reviewedCount} / legacy ${topic.legacyCount} / total ${topic.totalCount}</span>
    `;
    els.topicQualitySummary.appendChild(item);
  });
}

function renderQuestion() {
  const question = getCurrentQuestion();
  state.answered = false;
  els.explanationPanel.hidden = true;
  els.answerInput.value = "";
  els.answerInput.disabled = !question;
  els.checkButton.disabled = !question;
  els.markCorrectButton.disabled = true;
  els.markWrongButton.disabled = true;
  els.nextButton.disabled = true;

  if (!question) {
    els.currentTopicLabel.textContent = state.reviewMode ? "復習" : "論点を選択";
    els.questionTitle.textContent = state.reviewMode ? "復習対象はありません" : "左から論点を選んで開始";
    els.questionIndex.textContent = "-";
    els.questionDifficulty.textContent = "-";
    els.reviewPriority.hidden = true;
    els.reviewPriority.textContent = "-";
    els.questionText.textContent = state.reviewMode
      ? "間違えた問題がここに入ります。まずは論点別で何問か解いてください。"
      : "電車移動中に1問ずつ解けるよう、短めの入力式問題を表示します。";
    return;
  }

  const visible = getVisibleQuestions();
  const index = visible.findIndex((item) => item.id === question.id) + 1;
  els.currentTopicLabel.textContent = question.topic;
  els.questionTitle.textContent = "入力式問題";
  els.questionIndex.textContent = `${index}/${visible.length}`;
  els.questionDifficulty.textContent = question.difficulty;
  if (state.reviewMode) {
    const priority = getReviewStatus(question);
    const consecutiveWrongText = priority.consecutiveWrongCount > 0 ? `・連続ミス ${priority.consecutiveWrongCount}回` : "";
    els.reviewPriority.hidden = false;
    els.reviewPriority.textContent = `復習優先度: ${priority.label}・誤答 ${priority.wrongAttemptCount}回${consecutiveWrongText}`;
  } else {
    els.reviewPriority.hidden = true;
    els.reviewPriority.textContent = "-";
  }
  els.questionText.textContent = question.text;
}

function normalizeText(text) {
  return text
    .replace(/[（）()]/g, "")
    .replace(/[，、]/g, ",")
    .replace(/\s+/g, "")
    .trim();
}

function getQuestionAccountAliases(questionId) {
  const question = questions.find((item) => item.id === questionId);
  const acceptedAccounts = question?.acceptedAccounts || {};
  return Object.entries(acceptedAccounts).reduce((aliases, [canonical, variants]) => {
    const normalizedCanonical = normalizeText(canonical);
    aliases[normalizedCanonical] = normalizedCanonical;
    (variants || []).forEach((variant) => {
      aliases[normalizeText(variant)] = normalizedCanonical;
    });
    return aliases;
  }, {});
}

function normalizeAccountName(name, questionId) {
  const normalized = normalizeText(name)
    .replace(/借方|貸方|借|貸|勘定/g, "")
    .replace(/[・:/／/]/g, "")
    .replace(/円/g, "");
  const questionAliases = getQuestionAccountAliases(questionId);
  if (questionAliases[normalized]) return questionAliases[normalized];
  return accountAliases[normalized] || normalized;
}

function normalizeAmount(amount) {
  return Number(String(amount).replace(/,/g, ""));
}

function splitSideText(text) {
  const normalized = text
    .replace(/（/g, "(")
    .replace(/）/g, ")")
    .replace(/借方/g, "(借)")
    .replace(/貸方/g, "(貸)")
    .replace(/借\)/g, "借)")
    .replace(/貸\)/g, "貸)");
  const sides = [];
  const pattern = /\(?([借貸])\)?/g;
  const matches = [...normalized.matchAll(pattern)];
  matches.forEach((match, index) => {
    const start = match.index + match[0].length;
    const end = matches[index + 1]?.index ?? normalized.length;
    sides.push({ side: match[1], text: normalized.slice(start, end) });
  });
  return sides;
}

function extractEntries(text, questionId) {
  if (/仕訳\s*なし|仕訳なし|なし/.test(text)) return [{ side: "none", account: "仕訳なし", amount: 0 }];
  const sides = splitSideText(text);
  if (!sides.length) return [];
  return sides.flatMap(({ side, text: sideText }) => {
    const entries = [];
    const entryPattern = /([^0-9\n/・,，、]+?)\s*([0-9][0-9,]*)\s*円?/g;
    let match;
    while ((match = entryPattern.exec(sideText)) !== null) {
      const account = normalizeAccountName(match[1], questionId);
      const amount = normalizeAmount(match[2]);
      if (account && Number.isFinite(amount)) entries.push({ side, account, amount });
    }
    return entries;
  });
}

function sortEntries(entries) {
  return [...entries].sort((a, b) => {
    const left = `${a.side}:${a.account}:${a.amount}`;
    const right = `${b.side}:${b.account}:${b.amount}`;
    return left.localeCompare(right, "ja");
  });
}

function extractNumbers(text) {
  return [...normalizeText(text).matchAll(/[0-9][0-9,]*/g)].map((match) => normalizeAmount(match[0]));
}

function includesNormalized(text, keyword) {
  return normalizeText(text).includes(normalizeText(String(keyword)));
}

function gradeTextAnswer(userAnswer, modelAnswer, questionId) {
  const rule = textAnswerRules[questionId];
  const normalizedUser = normalizeText(userAnswer);
  if (rule) {
    const allOk = (rule.all || []).every((keyword) => includesNormalized(userAnswer, keyword));
    const anyOk = (rule.any || []).every((group) => group.some((keyword) => includesNormalized(userAnswer, keyword)));
    const userNumbers = extractNumbers(userAnswer);
    const amountsOk = (rule.amounts || []).every((amount) => userNumbers.includes(amount));
    const correct = allOk && anyOk && amountsOk;
    return {
      correct,
      expected: [],
      actual: [],
      reason: correct
        ? "文章回答の必須語句と金額が一致しました。"
        : "文章回答の必須語句または金額が不足しています。"
    };
  }

  const modelNumbers = extractNumbers(modelAnswer);
  const userNumbers = extractNumbers(userAnswer);
  const amountsOk = modelNumbers.every((amount) => userNumbers.includes(amount));
  const modelTerms = (normalizeText(modelAnswer).match(/[一-龠ぁ-んァ-ンーA-Za-z]{2,}/g) || [])
    .filter((term) => !["方向", "相手勘定", "認識する"].includes(term));
  const hits = modelTerms.filter((word) => normalizedUser.includes(normalizeText(word))).length;
  const termsOk = hits >= Math.max(1, Math.ceil(modelTerms.length * 0.5));
  return {
    correct: amountsOk && termsOk,
    expected: [],
    actual: [],
    reason: "文章回答の主要語句と金額で判定しました。"
  };
}

function gradeAmountAnswer(userAnswer, modelAnswer, questionId) {
  const expectedAmounts = extractNumbers(modelAnswer);
  const actualAmounts = extractNumbers(userAnswer);
  const correct = expectedAmounts.length > 0 && expectedAmounts.every((amount) => actualAmounts.includes(amount));
  return {
    correct,
    expected: expectedAmounts,
    actual: actualAmounts,
    reason: correct ? "金額が一致しました。" : "金額が一致しません。"
  };
}

function gradeJournalAnswer(userAnswer, modelAnswer, questionId) {
  const expected = sortEntries(extractEntries(modelAnswer, questionId));
  const actual = sortEntries(extractEntries(userAnswer, questionId));
  if (expected.length && expected[0].side === "none") {
    const correct = /仕訳\s*なし|仕訳なし|なし/.test(userAnswer);
    return { correct, expected, actual, reason: correct ? "仕訳なしを認識しました。" : "仕訳なしとして認識できませんでした。" };
  }
  if (!expected.length) {
    return gradeTextAnswer(userAnswer, modelAnswer, questionId);
  }
  if (expected.length !== actual.length) {
    return { correct: false, expected, actual, reason: `仕訳行数が違います。期待 ${expected.length} 件、入力 ${actual.length} 件。` };
  }
  const correct = expected.every((entry, index) => {
    const input = actual[index];
    return entry.side === input.side && entry.account === input.account && entry.amount === input.amount;
  });
  return {
    correct,
    expected,
    actual,
    reason: correct ? "借方/貸方、勘定科目、金額が一致しました。" : "借方/貸方、勘定科目、金額のどこかが一致しません。"
  };
}

function gradeAnswer(question, userAnswer) {
  switch (question.questionType) {
    case "journal":
      return gradeJournalAnswer(userAnswer, question.modelAnswer, question.id);
    case "amount":
      return gradeAmountAnswer(userAnswer, question.modelAnswer, question.id);
    case "text":
      return gradeTextAnswer(userAnswer, question.modelAnswer, question.id);
    case "strategy":
      return gradeTextAnswer(userAnswer, question.modelAnswer, question.id);
    default:
      return gradeJournalAnswer(userAnswer, question.modelAnswer, question.id);
  }
}

function formatEntries(entries) {
  if (!entries.length) return "抽出なし";
  return entries.map((entry) => {
    if (entry.side === "none") return "仕訳なし";
    return `${entry.side === "借" ? "借方" : "貸方"} ${entry.account} ${entry.amount.toLocaleString()}円`;
  }).join(" / ");
}

function formatAmounts(amounts) {
  if (!amounts.length) return "抽出なし";
  return amounts.map((amount) => `${amount.toLocaleString()}円`).join(" / ");
}

function formatGradeExpected(grade, question) {
  if (question.questionType === "amount") return formatAmounts(grade.expected);
  return formatEntries(grade.expected);
}

function formatGradeActual(grade, question) {
  if (question.questionType === "amount") return formatAmounts(grade.actual);
  return formatEntries(grade.actual);
}

function createAttemptId(answeredAt, questionId) {
  const randomPart = window.crypto?.randomUUID
    ? window.crypto.randomUUID()
    : Math.random().toString(36).slice(2, 10);
  return `${answeredAt}_${questionId}_${randomPart}`;
}

function buildAttempt(question, options) {
  return {
    attemptId: createAttemptId(options.answeredAt, question.id),
    questionId: question.id,
    topic: question.topic,
    subTopic: question.subTopic,
    difficulty: question.difficulty,
    questionType: question.questionType,
    correct: options.correct,
    userAnswer: options.userAnswer,
    autoGrade: options.autoGrade || null,
    manualOverride: options.manualOverride,
    answeredAt: options.answeredAt
  };
}

function showModelAnswer() {
  const question = getCurrentQuestion();
  if (!question) return;
  const grade = gradeAnswer(question, els.answerInput.value);
  const answeredAt = new Date().toISOString();
  const userAnswer = els.answerInput.value.trim();
  const autoGrade = {
    reason: grade.reason,
    expected: formatGradeExpected(grade, question),
    actual: formatGradeActual(grade, question)
  };
  state.answered = true;
  state.progress[question.id] = {
    correct: grade.correct,
    topic: question.topic,
    subTopic: question.subTopic,
    difficulty: question.difficulty,
    questionType: question.questionType,
    userAnswer,
    autoGrade,
    manualOverride: false,
    answeredAt
  };
  saveProgress(state.progress);
  addAttempt(buildAttempt(question, {
    correct: grade.correct,
    userAnswer,
    autoGrade,
    manualOverride: false,
    answeredAt
  }));
  els.resultLine.className = `result-line ${grade.correct ? "right" : "wrong"}`;
  els.resultLine.textContent = `${grade.correct ? "自動採点: 正解" : "自動採点: 復習対象"} - ${grade.reason}`;
  els.correctAnswer.textContent = question.modelAnswer;
  els.bookkeepingPoint.textContent = question.bookkeeping;
  els.theoryPoint.textContent = question.theory;
  els.standardPoint.textContent = question.standard;
  els.explanationPanel.hidden = false;
  els.checkButton.disabled = true;
  els.markCorrectButton.disabled = false;
  els.markWrongButton.disabled = false;
  els.nextButton.disabled = false;
  els.explanationPanel.scrollIntoView({ behavior: "smooth", block: "start" });
  renderProgress();
  renderTopics();
  renderStats();
  renderDailyStats();
}

function markAnswer(isCorrect) {
  const question = getCurrentQuestion();
  if (!question) return;
  const previousProgress = state.progress[question.id] || {};
  const answeredAt = new Date().toISOString();
  const userAnswer = els.answerInput.value.trim();
  state.progress[question.id] = {
    ...previousProgress,
    correct: isCorrect,
    topic: question.topic,
    subTopic: question.subTopic,
    difficulty: question.difficulty,
    questionType: question.questionType,
    userAnswer,
    manualOverride: true,
    answeredAt
  };
  saveProgress(state.progress);
  addAttempt(buildAttempt(question, {
    correct: isCorrect,
    userAnswer,
    autoGrade: previousProgress.autoGrade || null,
    manualOverride: true,
    answeredAt
  }));
  els.resultLine.className = `result-line ${isCorrect ? "right" : "wrong"}`;
  els.resultLine.textContent = isCorrect ? "正解として記録しました" : "復習リストに入れました";
  renderProgress();
  renderTopics();
  renderStats();
  renderDailyStats();
}

function selectFirstQuestion() {
  const visible = getVisibleQuestions();
  state.selectedQuestionId = visible[0]?.id || null;
  renderTopics();
  renderStats();
  renderTheoryCards();
  renderQuestion();
}

function goNextQuestion() {
  const visible = getVisibleQuestions();
  if (!visible.length) {
    state.selectedQuestionId = null;
    renderQuestion();
    return;
  }
  const currentIndex = visible.findIndex((item) => item.id === state.selectedQuestionId);
  const next = visible[(currentIndex + 1) % visible.length];
  state.selectedQuestionId = next.id;
  renderQuestion();
}

function shuffleQuestion() {
  const visible = getVisibleQuestions();
  if (!visible.length) return;
  const next = visible[Math.floor(Math.random() * visible.length)];
  state.selectedQuestionId = next.id;
  renderQuestion();
}

function setReviewMode(enabled) {
  state.reviewMode = enabled;
  els.allModeButton.classList.toggle("is-active", !enabled);
  els.reviewModeButton.classList.toggle("is-active", enabled);
  state.selectedTopic = null;
  selectFirstQuestion();
}

els.checkButton.addEventListener("click", showModelAnswer);
els.markCorrectButton.addEventListener("click", () => markAnswer(true));
els.markWrongButton.addEventListener("click", () => markAnswer(false));
els.nextButton.addEventListener("click", goNextQuestion);
els.shuffleButton.addEventListener("click", shuffleQuestion);
els.topicSearch.addEventListener("input", renderTopics);
els.theorySearch.addEventListener("input", renderTheoryCards);
els.allModeButton.addEventListener("click", () => setReviewMode(false));
els.reviewModeButton.addEventListener("click", () => setReviewMode(true));
els.resetButton.addEventListener("click", () => {
  if (!confirm("回答履歴と復習リストをリセットしますか？")) return;
  state.progress = clearProgress();
  clearAttempts();
  renderProgress();
  renderTopics();
  renderStats();
  renderDailyStats();
  renderQuestion();
});

renderProgress();
renderTopics();
renderStats();
renderDailyStats();
renderTheoryCards();
renderQuestionQualityStats();
selectFirstQuestion();
