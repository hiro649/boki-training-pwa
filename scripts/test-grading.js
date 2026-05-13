const fs = require("fs");
const path = require("path");
const vm = require("vm");

const rootDir = path.resolve(__dirname, "..");
const questionsPath = path.join(rootDir, "data", "questions.js");
const localOnlyAccountAliases = ["未収入金", "契約資産", "工事未収入金"];

function loadQuestionData() {
  const source = fs.readFileSync(questionsPath, "utf8");
  const context = vm.createContext({ console });
  const exportSource = [
    source,
    "this.__questions = questions;",
    "this.__textAnswerRules = typeof textAnswerRules !== 'undefined' ? textAnswerRules : {};",
    "this.__accountAliases = typeof accountAliases !== 'undefined' ? accountAliases : {};",
  ].join("\n");

  vm.runInContext(exportSource, context, { filename: questionsPath });
  return {
    questions: context.__questions,
    textAnswerRules: context.__textAnswerRules || {},
    accountAliases: context.__accountAliases || {},
  };
}

const { questions, textAnswerRules, accountAliases } = loadQuestionData();

function getQuestion(id) {
  const question = questions.find((item) => item.id === id);
  if (!question) throw new Error(`Question not found: ${id}`);
  return question;
}

function normalizeText(text) {
  return String(text || "")
    .replace(/[（）()]/g, "")
    .replace(/[，、]/g, ",")
    .replace(/\s+/g, "")
    .trim();
}

function getQuestionAccountAliases(questionId) {
  const question = getQuestion(questionId);
  const acceptedAccounts = question.acceptedAccounts || {};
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
  const normalized = String(text || "")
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
  if (/仕訳\s*なし|仕訳なし|なし/.test(text)) {
    return [{ side: "none", account: "仕訳なし", amount: 0 }];
  }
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
    return { correct: allOk && anyOk && amountsOk };
  }

  const modelNumbers = extractNumbers(modelAnswer);
  const userNumbers = extractNumbers(userAnswer);
  const amountsOk = modelNumbers.every((amount) => userNumbers.includes(amount));
  const modelTerms = (normalizeText(modelAnswer).match(/[一-龠ぁ-んァ-ンーA-Za-z]{2,}/g) || [])
    .filter((term) => !["方向", "相手勘定", "認識する"].includes(term));
  const hits = modelTerms.filter((word) => normalizedUser.includes(normalizeText(word))).length;
  const termsOk = hits >= Math.max(1, Math.ceil(modelTerms.length * 0.5));
  return { correct: amountsOk && termsOk };
}

function gradeAmountAnswer(userAnswer, modelAnswer) {
  const expectedAmounts = extractNumbers(modelAnswer);
  const actualAmounts = extractNumbers(userAnswer);
  return {
    correct: expectedAmounts.length > 0 && expectedAmounts.every((amount) => actualAmounts.includes(amount)),
  };
}

function gradeJournalAnswer(userAnswer, modelAnswer, questionId) {
  const expected = sortEntries(extractEntries(modelAnswer, questionId));
  const actual = sortEntries(extractEntries(userAnswer, questionId));
  if (expected.length && expected[0].side === "none") {
    return { correct: /仕訳\s*なし|仕訳なし|なし/.test(userAnswer) };
  }
  if (!expected.length) {
    return gradeTextAnswer(userAnswer, modelAnswer, questionId);
  }
  if (expected.length !== actual.length) {
    return { correct: false };
  }
  return {
    correct: expected.every((entry, index) => {
      const input = actual[index];
      return entry.side === input.side && entry.account === input.account && entry.amount === input.amount;
    }),
  };
}

function gradeAnswer(question, userAnswer) {
  switch (question.questionType) {
    case "journal":
      return gradeJournalAnswer(userAnswer, question.modelAnswer, question.id);
    case "amount":
      return gradeAmountAnswer(userAnswer, question.modelAnswer);
    case "text":
    case "strategy":
      return gradeTextAnswer(userAnswer, question.modelAnswer, question.id);
    default:
      return gradeJournalAnswer(userAnswer, question.modelAnswer, question.id);
  }
}

const tests = [];

function test(name, fn) {
  tests.push({ name, fn });
}

function expectCorrect(questionId, userAnswer) {
  const question = getQuestion(questionId);
  const result = gradeAnswer(question, userAnswer);
  if (!result.correct) {
    throw new Error(`${questionId} was not graded correct`);
  }
}

test("construction-06 accepts 未収入金", () => {
  expectCorrect("construction-06", "（借）未収入金 180,000 /（貸）完成工事高 180,000");
});

test("construction-06 accepts 契約資産", () => {
  expectCorrect("construction-06", "（借）契約資産 180,000 /（貸）完成工事高 180,000");
});

test("construction-06 accepts 工事未収入金", () => {
  expectCorrect("construction-06", "（借）工事未収入金 180,000 /（貸）完成工事高 180,000");
});

test("construction-08 accepts 完成工事未収入金", () => {
  expectCorrect("construction-08", "（借）完成工事未収入金 400,000 /（貸）完成工事高 400,000");
});

test("construction-08 accepts 未収入金", () => {
  expectCorrect("construction-08", "（借）未収入金 400,000 /（貸）完成工事高 400,000");
});

test("construction-08 accepts 契約資産", () => {
  expectCorrect("construction-08", "（借）契約資産 400,000 /（貸）完成工事高 400,000");
});

test("construction-08 accepts 工事未収入金", () => {
  expectCorrect("construction-08", "（借）工事未収入金 400,000 /（貸）完成工事高 400,000");
});

test("local receivable aliases are not global accountAliases", () => {
  const leaked = localOnlyAccountAliases.filter((account) =>
    Object.prototype.hasOwnProperty.call(accountAliases, account)
  );
  if (leaked.length) {
    throw new Error(`local aliases leaked into accountAliases: ${leaked.join(", ")}`);
  }
});

test("acceptedAccounts is limited to construction revenue questions", () => {
  const questionIds = questions
    .filter((question) => Object.keys(question.acceptedAccounts || {}).length > 0)
    .map((question) => question.id)
    .sort();
  const expectedIds = ["construction-06", "construction-08"];
  if (questionIds.length !== expectedIds.length || questionIds.some((id, index) => id !== expectedIds[index])) {
    throw new Error(`unexpected acceptedAccounts questions: ${questionIds.join(", ")}`);
  }
});

test("journal exact answer grades correct", () => {
  const question = questions.find((item) => item.questionType === "journal" && item.id !== "construction-06");
  if (!question) throw new Error("journal question not found");
  expectCorrect(question.id, question.modelAnswer);
});

test("amount answer grades correct", () => {
  expectCorrect("construction-03", "250,000円");
});

test("textAnswerRules answer grades correct", () => {
  expectCorrect("construction-02", "進捗率は25%です");
});

function main() {
  const failures = [];

  tests.forEach(({ name, fn }) => {
    try {
      fn();
    } catch (error) {
      failures.push({ name, error });
    }
  });

  const successCount = tests.length - failures.length;
  console.log("Grading behavior test report");
  console.log("============================");
  console.log(`Test count: ${tests.length}`);
  console.log(`Success count: ${successCount}`);
  console.log(`Failure count: ${failures.length}`);

  if (failures.length) {
    console.log("\nFailures");
    failures.forEach(({ name, error }) => {
      console.log(`  - ${name}: ${error.message}`);
    });
    console.log("\nFAIL");
    process.exit(1);
  }

  console.log("\nFailures");
  console.log("  none");
  console.log("\nPASS");
}

main();
