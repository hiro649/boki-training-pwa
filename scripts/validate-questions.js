const fs = require("fs");
const path = require("path");
const vm = require("vm");

const rootDir = path.resolve(__dirname, "..");
const questionsPath = path.join(rootDir, "data", "questions.js");
const readmePath = path.join(rootDir, "README.md");

const validQuestionTypes = new Set(["journal", "amount", "text", "strategy"]);
// Production question data must be reviewed. Other statuses are recognized as
// valid status values, but the normal validator intentionally fails them so
// draft or needsReview questions do not slip into the app's main dataset.
const validQualityStatuses = new Set(["reviewed", "needsReview", "draft", "legacy"]);
const idPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*-\d{2}$/;
const localOnlyAccountAliases = new Set(["未収入金", "契約資産", "工事未収入金"]);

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

function readReadme() {
  try {
    return fs.readFileSync(readmePath, "utf8");
  } catch (error) {
    return "";
  }
}

function isBlank(value) {
  return value === undefined || value === null || String(value).trim() === "";
}

function compact(value) {
  return String(value || "").replace(/\s+/g, "");
}

function extractNumbers(text) {
  const matches = String(text || "").match(/[0-9][0-9,]*/g) || [];
  return matches
    .map((value) => Number(value.replace(/,/g, "")))
    .filter((value) => Number.isFinite(value));
}

function getIdPrefix(id) {
  const match = String(id || "").match(/^(.+)-(\d{2})$/);
  if (!match) return "";
  return match[1];
}

function getIdNumber(id) {
  const match = String(id || "").match(/-(\d{2})$/);
  if (!match) return null;
  return Number(match[1]);
}

function increment(map, key) {
  const label = isBlank(key) ? "(blank)" : String(key);
  map.set(label, (map.get(label) || 0) + 1);
}

function pushGrouped(group, key, message) {
  if (!group.has(key)) group.set(key, []);
  group.get(key).push(message);
}

function formatCounts(map) {
  return Array.from(map.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "ja"))
    .map(([key, count]) => `  - ${key}: ${count}`);
}

function formatGrouped(group) {
  return Array.from(group.entries())
    .sort((a, b) => a[0].localeCompare(b[0], "ja"))
    .flatMap(([key, values]) => values.map((value) => `  - ${key}: ${value}`));
}

function getJournalSideTotals(modelAnswer) {
  const normalized = String(modelAnswer || "")
    .replace(/（/g, "(")
    .replace(/）/g, ")")
    .replace(/／/g, "/");
  const markerPattern = /\((借|貸)\)|\b(借方|貸方)\b/g;
  const markers = [];
  let match;

  while ((match = markerPattern.exec(normalized)) !== null) {
    const label = match[1] || match[2];
    markers.push({
      side: label.startsWith("借") ? "debit" : "credit",
      index: match.index,
      markerLength: match[0].length,
    });
  }

  if (markers.length === 0) {
    return { debit: 0, credit: 0, foundAmounts: false, comparable: false, hasBothSides: false };
  }

  let debit = 0;
  let credit = 0;
  let foundAmounts = false;
  const sides = new Set();

  markers.forEach((marker, index) => {
    sides.add(marker.side);
    const start = marker.index + marker.markerLength;
    const end = index + 1 < markers.length ? markers[index + 1].index : normalized.length;
    const section = normalized.slice(start, end);
    const sectionTotal = extractNumbers(section).reduce((sum, amount) => sum + amount, 0);
    if (sectionTotal > 0) foundAmounts = true;
    if (marker.side === "debit") debit += sectionTotal;
    if (marker.side === "credit") credit += sectionTotal;
  });

  return {
    debit,
    credit,
    foundAmounts,
    comparable: debit > 0 && credit > 0,
    hasBothSides: sides.has("debit") && sides.has("credit"),
  };
}

function validateQuestion(question, index, seenIds, textAnswerRules, reports) {
  const label = question && question.id ? question.id : `index:${index}`;

  if (!question || typeof question !== "object") {
    reports.errors.push(`${label}: invalid question object`);
    return;
  }

  validateBasicFields(question, label, seenIds, reports);
  validateIdFormat(question, label, reports);
  validateTags(question, label, reports);
  validateSubTopic(question, label, reports);
  validateStandard(question, label, reports);
  validateAcceptedAccounts(question, label, reports);

  if (compact(question.bookkeeping).length < 20) {
    reports.warnings.push(`${label}: bookkeeping may be too short`);
  }

  if (compact(question.theory).length < 20) {
    reports.warnings.push(`${label}: theory may be too short`);
  }

  switch (question.questionType) {
    case "journal":
      validateJournalQuestion(question, label, reports);
      break;
    case "amount":
      validateAmountQuestion(question, label, reports);
      break;
    case "text":
    case "strategy":
      validateTextQuestion(question, label, textAnswerRules, reports);
      break;
    default:
      break;
  }
}

function validateAcceptedAccounts(question, label, reports) {
  if (question.acceptedAccounts === undefined || question.acceptedAccounts === null) return;

  if (Array.isArray(question.acceptedAccounts) || typeof question.acceptedAccounts !== "object") {
    reports.errors.push(`${label}: acceptedAccounts must be an object`);
    return;
  }

  const entries = Object.entries(question.acceptedAccounts);
  if (entries.length > 0) {
    reports.acceptedAccountsQuestionCount += 1;
  }

  entries.forEach(([canonical, aliases]) => {
    if (isBlank(canonical)) {
      reports.errors.push(`${label}: acceptedAccounts has a blank canonical account`);
    }

    if (!Array.isArray(aliases)) {
      reports.errors.push(`${label}: acceptedAccounts.${canonical || "(blank)"} must be an array`);
      return;
    }

    const seenAliases = new Set();
    aliases.forEach((alias) => {
      reports.acceptedAccountsAliasCount += 1;

      if (isBlank(alias)) {
        reports.errors.push(`${label}: acceptedAccounts.${canonical || "(blank)"} contains a blank alias`);
        return;
      }

      const normalizedAlias = String(alias).trim();
      const normalizedCanonical = String(canonical).trim();
      if (seenAliases.has(normalizedAlias)) {
        reports.errors.push(`${label}: acceptedAccounts.${canonical} contains a duplicate alias (${normalizedAlias})`);
      }
      if (normalizedAlias === normalizedCanonical) {
        reports.warnings.push(`${label}: acceptedAccounts alias is identical to canonical (${normalizedAlias})`);
      }
      seenAliases.add(normalizedAlias);
    });
  });
}

function validateBasicFields(question, label, seenIds, reports) {
  if (isBlank(question.id)) {
    reports.errors.push(`${label}: id is blank`);
  } else if (seenIds.has(question.id)) {
    reports.errors.push(`${label}: duplicate id`);
  } else {
    seenIds.add(question.id);
  }

  [
    "topic",
    "subTopic",
    "difficulty",
    "questionType",
    "text",
    "modelAnswer",
    "bookkeeping",
    "theory",
    "standard",
    "sourceNote",
    "lastReviewedAt",
  ].forEach((field) => {
    if (isBlank(question[field])) {
      reports.errors.push(`${label}: ${field} is blank`);
    }
  });

  if (!Array.isArray(question.tags) || question.tags.length === 0) {
    reports.errors.push(`${label}: tags must be a non-empty array`);
  }

  if (!validQuestionTypes.has(question.questionType)) {
    reports.errors.push(`${label}: invalid questionType (${question.questionType})`);
  }

  if (!validQualityStatuses.has(question.qualityStatus)) {
    reports.errors.push(`${label}: invalid qualityStatus (${question.qualityStatus})`);
  }

  if (question.qualityStatus !== "reviewed") {
    reports.errors.push(`${label}: qualityStatus must be reviewed (${question.qualityStatus})`);
  }
}

function validateIdFormat(question, label, reports) {
  if (!isBlank(question.id) && !idPattern.test(question.id)) {
    reports.warnings.push(`${label}: id format should be lowercase-hyphen-plus-2-digit suffix`);
  }
}

function validateTags(question, label, reports) {
  if (!Array.isArray(question.tags)) return;

  if (question.tags.length < 2) {
    pushGrouped(reports.tagsQualityWarnings, label, "tags has fewer than 2 items");
    reports.warnings.push(`${label}: tags has fewer than 2 items`);
  }

  if (question.tags.length >= 8) {
    pushGrouped(reports.tagsQualityWarnings, label, "tags has 8 or more items");
    reports.warnings.push(`${label}: tags has 8 or more items`);
  }

  const normalized = new Set();
  question.tags.forEach((tag) => {
    if (isBlank(tag)) {
      reports.errors.push(`${label}: tags contains a blank item`);
      return;
    }
    const key = String(tag).trim();
    if (normalized.has(key)) {
      pushGrouped(reports.tagsQualityWarnings, label, `duplicate tag (${key})`);
      reports.warnings.push(`${label}: duplicate tag (${key})`);
    }
    normalized.add(key);
  });
}

function validateSubTopic(question, label, reports) {
  if (isBlank(question.subTopic)) return;
  if (question.subTopic === question.topic) {
    reports.warnings.push(`${label}: subTopic is identical to topic`);
  }
  if (compact(question.subTopic).length <= 2) {
    reports.warnings.push(`${label}: subTopic may be too short`);
  }
}

function validateStandard(question, label, reports) {
  const length = compact(question.standard).length;
  if (length > 0 && length < 20) {
    pushGrouped(reports.standardQualityWarnings, label, "standard may be too short");
    reports.warnings.push(`${label}: standard may be too short`);
  }
  if (length > 800) {
    pushGrouped(reports.standardQualityWarnings, label, "standard may be too long");
    reports.warnings.push(`${label}: standard may be too long`);
  }
}

function validateJournalQuestion(question, label, reports) {
  const modelAnswer = String(question.modelAnswer || "");
  if (/仕訳\s*なし|仕訳なし/.test(modelAnswer)) return;

  if (!/[借貸]/.test(modelAnswer)) {
    reports.errors.push(`${label}: journal answer has no debit/credit marker`);
    return;
  }

  const totals = getJournalSideTotals(modelAnswer);
  if (totals.hasBothSides && !totals.comparable) {
    reports.warnings.push(`${label}: journal has both sides but amount totals are not comparable`);
    return;
  }

  if (!totals.foundAmounts) {
    reports.warnings.push(`${label}: journal amount extraction failed`);
    return;
  }

  if (totals.comparable && totals.debit !== totals.credit) {
    reports.errors.push(`${label}: debit total ${totals.debit} does not match credit total ${totals.credit}`);
  }
}

function validateAmountQuestion(question, label, reports) {
  const answerAmounts = extractNumbers(question.modelAnswer);
  const textAmounts = extractNumbers(question.text);

  if (answerAmounts.length === 0) {
    reports.errors.push(`${label}: amount answer has no numeric amount`);
  }

  if (answerAmounts.length > 1) {
    reports.warnings.push(`${label}: amount answer has multiple numeric amounts`);
  }

  if (textAmounts.length === 0) {
    reports.warnings.push(`${label}: amount question text has no numeric premise`);
  }
}

function validateTextQuestion(question, label, textAnswerRules, reports) {
  if (compact(question.modelAnswer).length < 5) {
    reports.warnings.push(`${label}: ${question.questionType} answer may be too short`);
  }

  const rule = textAnswerRules[question.id];
  if (!rule) {
    reports.warnings.push(`${label}: missing textAnswerRules`);
    return;
  }

  reports.ruleInfos.push(`${label}: ${JSON.stringify(rule)}`);
  const hasAnyRule = ["all", "any", "amounts"].some((key) => Array.isArray(rule[key]) && rule[key].length > 0);
  if (!hasAnyRule) {
    reports.warnings.push(`${label}: textAnswerRules is empty or has no all/any/amounts`);
  }
}

function buildSequenceWarnings(prefixMap) {
  const warnings = [];
  for (const [prefix, numbers] of prefixMap.entries()) {
    if (numbers.length < 2) continue;
    const uniqueNumbers = Array.from(new Set(numbers)).sort((a, b) => a - b);
    const min = uniqueNumbers[0];
    const max = uniqueNumbers[uniqueNumbers.length - 1];
    const missing = [];
    for (let number = min; number <= max; number += 1) {
      if (!uniqueNumbers.includes(number)) {
        missing.push(String(number).padStart(2, "0"));
      }
    }
    if (missing.length > 0) {
      warnings.push(`${prefix}: missing ${missing.join(", ")}`);
    }
  }
  return warnings;
}

function findReadmeQuestionCounts(readmeText, currentCount) {
  const matches = [];
  const pattern = /総問題数\s*([0-9]+)\s*問/g;
  let match;
  while ((match = pattern.exec(readmeText)) !== null) {
    const count = Number(match[1]);
    const start = Math.max(0, match.index - 40);
    const end = Math.min(readmeText.length, match.index + 80);
    const context = readmeText.slice(start, end).replace(/\s+/g, " ").trim();
    matches.push({ count, context });
  }

  const currentWarnings = matches
    .filter((item) => item.count !== currentCount)
    .filter((item) => !/から\s*[0-9]+\s*問|[0-9]+\s*問\s*から|履歴|なりました/.test(item.context))
    .map((item) => `README count ${item.count} may differ from questions.length ${currentCount}: ${item.context}`);

  return { matches, warnings: currentWarnings };
}

function validateGlobalAccountAliases(accountAliases, reports) {
  localOnlyAccountAliases.forEach((account) => {
    if (Object.prototype.hasOwnProperty.call(accountAliases, account)) {
      reports.warnings.push(
        `accountAliases: ${account} should stay local to acceptedAccounts because it may affect unrelated receivable questions`
      );
    }
  });
}

function printSection(title, lines) {
  console.log(`\n${title}`);
  if (!lines.length) {
    console.log("  none");
    return;
  }
  lines.forEach((line) => console.log(line));
}

function main() {
  const reports = {
    errors: [],
    warnings: [],
    ruleInfos: [],
    tagsQualityWarnings: new Map(),
    standardQualityWarnings: new Map(),
    acceptedAccountsQuestionCount: 0,
    acceptedAccountsAliasCount: 0,
  };
  let data;

  try {
    data = loadQuestionData();
  } catch (error) {
    console.error("Failed to load data/questions.js");
    console.error(error && error.stack ? error.stack : error);
    process.exit(1);
  }

  const { questions, textAnswerRules, accountAliases } = data;
  if (!Array.isArray(questions)) {
    console.error("FAIL: questions is not an array");
    process.exit(1);
  }

  const seenIds = new Set();
  const topicCounts = new Map();
  const typeCounts = new Map();
  const difficultyCounts = new Map();
  const prefixCounts = new Map();
  const prefixNumbers = new Map();
  let reviewedCount = 0;
  let legacyOrDraftCount = 0;

  questions.forEach((question, index) => {
    increment(topicCounts, question.topic);
    increment(typeCounts, question.questionType);
    increment(difficultyCounts, question.difficulty);

    const prefix = getIdPrefix(question.id);
    const number = getIdNumber(question.id);
    if (prefix) {
      increment(prefixCounts, prefix);
      if (!prefixNumbers.has(prefix)) prefixNumbers.set(prefix, []);
      if (number !== null) prefixNumbers.get(prefix).push(number);
    }

    if (question.qualityStatus === "reviewed") reviewedCount += 1;
    if (question.qualityStatus === "legacy" || question.qualityStatus === "draft") {
      legacyOrDraftCount += 1;
    }

    validateQuestion(question, index, seenIds, textAnswerRules, reports);
  });

  validateGlobalAccountAliases(accountAliases, reports);

  const sequenceWarnings = buildSequenceWarnings(prefixNumbers);
  sequenceWarnings.forEach((warning) => reports.warnings.push(`ID sequence: ${warning}`));

  const readmeChecks = findReadmeQuestionCounts(readReadme(), questions.length);
  readmeChecks.warnings.forEach((warning) => reports.warnings.push(warning));

  console.log("Question data validation report");
  console.log("================================");
  console.log(`Total questions: ${questions.length}`);
  console.log(`Reviewed count: ${reviewedCount}`);
  console.log(`Legacy or draft count: ${legacyOrDraftCount}`);
  console.log(`acceptedAccounts question count: ${reports.acceptedAccountsQuestionCount}`);
  console.log(`acceptedAccounts alias count: ${reports.acceptedAccountsAliasCount}`);
  console.log(`Error count: ${reports.errors.length}`);
  console.log(`Warning count: ${reports.warnings.length}`);
  printSection("Topic counts", formatCounts(topicCounts));
  printSection("QuestionType counts", formatCounts(typeCounts));
  printSection("Difficulty counts", formatCounts(difficultyCounts));
  printSection("ID prefix counts", formatCounts(prefixCounts));
  printSection("README total question count mentions", readmeChecks.matches.map((item) => `  - ${item.count}: ${item.context}`));
  printSection("ID sequence gaps", sequenceWarnings.map((message) => `  - ${message}`));
  printSection("acceptedAccounts summary", [
    `  - questions with acceptedAccounts: ${reports.acceptedAccountsQuestionCount}`,
    `  - total aliases: ${reports.acceptedAccountsAliasCount}`,
  ]);
  printSection("Tags quality warnings", formatGrouped(reports.tagsQualityWarnings));
  printSection("Standard quality warnings", formatGrouped(reports.standardQualityWarnings));
  printSection("textAnswerRules info", reports.ruleInfos.map((message) => `  - ${message}`));
  printSection("Errors", reports.errors.map((message) => `  - ${message}`));
  printSection("Warnings", reports.warnings.map((message) => `  - ${message}`));

  if (reports.errors.length > 0) {
    console.log("\nFAIL");
    process.exit(1);
  }

  console.log("\nPASS");
}

main();
