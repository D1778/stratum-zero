// Reference functions and generated judge inputs are only imported by server modules and tests.
type List = number[];
type Task = [string, string, string, string, (a: List) => number];
const sum = (a: List) => a.reduce((s, n) => s + n, 0);
function chain(a: List, ok: (x: number, y: number) => boolean) {
  let best = 1,
    n = 1;
  for (let i = 1; i < a.length; i++) {
    n = ok(a[i - 1], a[i]) ? n + 1 : 1;
    best = Math.max(n, best);
  }
  return best;
}
function windows(a: List, ok: (s: List) => boolean) {
  let n = 0;
  for (let i = 0; i < a.length; i++)
    for (let j = i + 1; j <= a.length; j++) if (ok(a.slice(i, j))) n++;
  return n;
}
function lis(a: List, weak = false) {
  const dp = a.map(() => 1);
  for (let i = 0; i < a.length; i++)
    for (let j = 0; j < i; j++)
      if (a[i] > a[j] || (weak && a[i] === a[j])) dp[i] = Math.max(dp[i], 1 + dp[j]);
  return Math.max(...dp);
}
const tasks: Task[] = [
  [
    "Signal sum",
    "Arrays",
    "Return the sum of all readings.",
    "Accumulate each value into a running total. O(n) time and constant space.",
    sum,
  ],
  [
    "Cold fronts",
    "Arrays",
    "Count the strictly negative readings.",
    "Count values below zero in one pass.",
    (a) => a.filter((n) => n < 0).length,
  ],
  [
    "Power range",
    "Arrays",
    "Return the largest value minus the smallest.",
    "Track a running minimum and maximum in one pass.",
    (a) => Math.max(...a) - Math.min(...a),
  ],
  [
    "Clean channels",
    "Sets",
    "Count the distinct readings.",
    "Insert values into a set and return its size.",
    (a) => new Set(a).size,
  ],
  [
    "Mirror signal",
    "Strings",
    "Return 1 if the list reads the same backwards, otherwise 0.",
    "Compare both ends and move the pointers inward.",
    (a) => +a.every((v, i) => v === a[a.length - 1 - i]),
  ],
  [
    "Rising edges",
    "Arrays",
    "Count adjacent pairs where the second value exceeds the first.",
    "Start at index 1 and compare with the previous entry.",
    (a) => a.filter((x, i) => x > a[i - 1]).length,
  ],
  [
    "High ground",
    "Arrays",
    "Count interior readings strictly larger than both neighbours.",
    "Only inspect indices 1 through length minus two.",
    (a) => a.filter((x, i) => x > a[i - 1] && x > a[i + 1]).length,
  ],
  [
    "Backup maximum",
    "Sorting",
    "Return the second largest distinct reading. If all are equal return the only value.",
    "Track two different maxima or sort the distinct values.",
    (a) => [...new Set(a)].sort((a, b) => b - a)[1] ?? a[0],
  ],
  [
    "First solo",
    "Maps",
    "Return the index of the first value that occurs once, or −1 if none.",
    "Count frequencies, then scan the original order.",
    (a) => a.findIndex((v) => a.indexOf(v) === a.lastIndexOf(v)),
  ],
  [
    "Signal drift",
    "Arrays",
    "Sum absolute differences between adjacent values.",
    "Skip the first item and add each absolute change.",
    (a) => sum(a.slice(1).map((v, i) => Math.abs(v - a[i]))),
  ],
  [
    "Low median",
    "Sorting",
    "Return the middle value after sorting. For even lengths choose the lower middle.",
    "Use numeric sort and index floor((n−1)/2).",
    (a) => a.sort((a, b) => a - b)[Math.floor((a.length - 1) / 2)],
  ],
  [
    "Parity switch",
    "Arrays",
    "Count adjacent pairs of different parity.",
    "Test the parity of the difference, including negative differences.",
    (a) => a.filter((n, i) => i && Math.abs(n - a[i - 1]) % 2 === 1).length,
  ],
  [
    "Record highs",
    "Arrays",
    "Count values strictly larger than every earlier value. Count the first.",
    "Start with a maximum of negative infinity.",
    (a) => a.filter((x, i) => x > Math.max(...a.slice(0, i))).length,
  ],
  [
    "Plateau",
    "Runs",
    "Find the longest contiguous streak of equal values.",
    "Keep the current run length and the best so far.",
    (a) => chain(a, (x, y) => x === y),
  ],
  [
    "Steady climb",
    "Runs",
    "Find the longest strictly increasing contiguous segment length.",
    "Reset the current length on equality or decline.",
    (a) => chain(a, (x, y) => x < y),
  ],
  [
    "Echo pairs",
    "Maps",
    "Count pairs of positions i < j holding equal readings.",
    "For each value add its frequency so far, then increment that frequency.",
    (a) => sum(a.map((v, i) => a.slice(0, i).filter((x) => x === v).length)),
  ],
  [
    "Balanced station",
    "Prefix sums",
    "Return the first index where the sum on the left equals the sum on the right. Exclude the index itself. Return −1 if none.",
    "Maintain the sum before i. Subtract that and a[i] from the total to get the right sum.",
    (a) => a.findIndex((_, i) => sum(a.slice(0, i)) === sum(a.slice(i + 1))),
  ],
  [
    "Single trade",
    "Greedy",
    "Find the largest gain from buying once and selling later. Return 0 if no gain is possible.",
    "Track the minimum earlier price and best gain.",
    (a) => Math.max(0, ...a.map((x, i) => x - Math.min(...a.slice(0, i + 1)))),
  ],
  [
    "Cancel pairs",
    "Stack",
    "Repeatedly remove adjacent equal pairs until none remain. Return the remaining length.",
    "Push each item unless it matches the stack top. On a match pop instead.",
    (a) => {
      const stack: List = [];
      for (const n of a)
        if (stack.at(-1) === n) stack.pop();
        else stack.push(n);
      return stack.length;
    },
  ],
  [
    "Missing channel",
    "Sets",
    "Find the smallest positive integer missing from the array.",
    "Use a set and check candidates starting at 1.",
    (a) => {
      let n = 1;
      while (a.includes(n)) n++;
      return n;
    },
  ],
  [
    "Max burst",
    "Dynamic programming",
    "Find the largest sum of a nonempty contiguous subarray.",
    "At each position choose between starting fresh or extending the previous sum.",
    (a) => {
      let best = -Infinity,
        s = 0;
      for (const n of a) {
        s = Math.max(n, n + s);
        best = Math.max(best, s);
      }
      return best;
    },
  ],
  [
    "Mirror pairs",
    "Maps",
    "Count pairs i < j whose sum is zero.",
    "Track earlier values in a frequency map and look up the negated value.",
    (a) => sum(a.map((n, i) => a.slice(0, i).filter((x) => x === -n).length)),
  ],
  [
    "Nearest repeat",
    "Maps",
    "Find the minimum index gap between equal values. Return −1 if none.",
    "Store the most recent index for each value.",
    (a) => {
      let gap = Infinity;
      a.forEach((n, i) => {
        const j = a.indexOf(n, i + 1);
        if (j >= 0) gap = Math.min(gap, j - i);
      });
      return isFinite(gap) ? gap : -1;
    },
  ],
  [
    "Contiguous spectrum",
    "Sets",
    "Find the length of the longest run of consecutive integers present, ignoring duplicates and order.",
    "Expand a run only from values without a predecessor.",
    (a) =>
      chain(
        [...new Set(a)].sort((a, b) => a - b),
        (x, y) => y === x + 1,
      ),
  ],
  [
    "Safe houses",
    "Dynamic programming",
    "Maximize the sum of selected readings with no adjacent indices. Selecting none is allowed.",
    "Maintain the best for the previous two prefixes.",
    (a) => {
      let x = 0,
        y = 0;
      for (const n of a) [x, y] = [y, Math.max(y, x + n)];
      return y;
    },
  ],
  [
    "Frequency crown",
    "Maps",
    "Return the most frequent reading, breaking ties by smallest value.",
    "Compare frequency first, then numeric value.",
    (a) =>
      [...a].sort(
        (x, y) => a.filter((n) => n === y).length - a.filter((n) => n === x).length || x - y,
      )[0],
  ],
  [
    "Left rotation",
    "Arrays",
    "Find the minimum number of left rotations needed to make the list nondecreasing. Return −1 if impossible.",
    "Look for the single circular descent and check the resulting order.",
    (a) =>
      a.findIndex((_, i) =>
        [...a.slice(i), ...a.slice(0, i)].every((v, j, b) => !j || v >= b[j - 1]),
      ),
  ],
  [
    "Zero windows",
    "Prefix sums",
    "Count nonempty contiguous subarrays with sum zero.",
    "Equal prefix sums enclose a zero sum. Count matches using a frequency map.",
    (a) => windows(a, (s) => sum(s) === 0),
  ],
  [
    "Opposite teams",
    "Prefix sums",
    "Count nonempty contiguous segments with equal numbers of even and odd values.",
    "Replace even by 1 and odd by −1, then count repeated prefix sums.",
    (a) => windows(a, (s) => s.filter((n) => n % 2 === 0).length * 2 === s.length),
  ],
  [
    "Distinct windows",
    "Sliding window",
    "Count nonempty contiguous segments with all elements distinct.",
    "Use a sliding left boundary after the most recent duplicate. Add the current window length.",
    (a) => windows(a, (s) => new Set(s).size === s.length),
  ],
  [
    "Inversion count",
    "Sorting",
    "Count index pairs i < j where the earlier value is greater.",
    "Merge sorted halves and count remaining left items on each right-side win.",
    (a) => sum(a.map((v, i) => a.slice(0, i).filter((n) => n > v).length)),
  ],
  [
    "Silent reservoir",
    "Two pointers",
    "Each height is the absolute value of a reading. Find total rainwater trapped between unit-width columns.",
    "Each column holds the smaller of its left and right maxima minus its height.",
    (a) => {
      const b = a.map(Math.abs);
      return sum(
        b.map((v, i) => Math.min(Math.max(...b.slice(0, i + 1)), Math.max(...b.slice(i))) - v),
      );
    },
  ],
  [
    "Longest ascent",
    "Dynamic programming",
    "Return the longest strictly increasing subsequence length. Indices may be skipped.",
    "For each item extend the best earlier subsequence ending in a smaller value.",
    (a) => lis(a),
  ],
  [
    "Stable sequence",
    "Dynamic programming",
    "Minimum deletions needed for a nondecreasing sequence.",
    "Subtract the longest nondecreasing subsequence length from the total.",
    (a) => a.length - lis(a, true),
  ],
  [
    "Thermal peaks",
    "Monotonic stack",
    "For every position find the distance to the next strictly larger value on the right. Missing distances are zero. Sum the distances.",
    "Resolve pending indices in a decreasing stack when a larger value arrives.",
    (a) => sum(a.map((v, i) => Math.max(0, a.findIndex((x, j) => j > i && x > v) - i))),
  ],
  [
    "Signal triangles",
    "Combinatorics",
    "Count triples i < j < k whose values sum to zero. Count index triples separately.",
    "For each fixed first index count complementary pairs in the remaining suffix.",
    (a) => {
      let c = 0;
      for (let i = 0; i < a.length; i++)
        for (let j = i + 1; j < a.length; j++)
          for (let k = j + 1; k < a.length; k++) if (a[i] + a[j] + a[k] === 0) c++;
      return c;
    },
  ],
  [
    "Skyline",
    "Stack",
    "Use absolute readings as histogram heights. Return the largest rectangle area spanning adjacent unit bars.",
    "Maintain an increasing stack of heights and their earliest possible start.",
    (a) => {
      let m = 0;
      for (let i = 0; i < a.length; i++)
        for (let j = i; j < a.length; j++)
          m = Math.max(m, (j - i + 1) * Math.min(...a.slice(i, j + 1).map(Math.abs)));
      return m;
    },
  ],
  [
    "Even split",
    "Dynamic programming",
    "Return 1 if the array can be divided into two equal-sum groups, otherwise 0. Either group may be empty.",
    "Keep a set of reachable sums, updating from a snapshot for each value.",
    (a) => {
      let s = new Set([0]);
      for (const n of a) s = new Set([...s, ...Array.from(s, (x) => x + n)]);
      return +s.has(sum(a) / 2);
    },
  ],
  [
    "Relay jumps",
    "Greedy",
    "From each index jump forward by up to its absolute value. Return minimum jumps from the first index to the last, or −1.",
    "Keep the farthest reach within each breadth-first layer.",
    (a) => {
      const dp = a.map(() => Infinity);
      dp[0] = 0;
      for (let i = 0; i < a.length; i++)
        for (let j = i + 1; j <= i + Math.abs(a[i]) && j < a.length; j++)
          dp[j] = Math.min(dp[j], dp[i] + 1);
      return isFinite(dp.at(-1)!) ? dp.at(-1)! : -1;
    },
  ],
  [
    "Circular burst",
    "Dynamic programming",
    "Find the maximum nonempty circular segment sum using each index at most once.",
    "Compare the best ordinary sum with the total minus the minimum segment. Handle all-negative arrays separately.",
    (a) => {
      let best = -Infinity;
      for (let i = 0; i < a.length; i++) {
        let s = 0;
        for (let j = 0; j < a.length; j++) {
          s += a[(i + j) % a.length];
          best = Math.max(best, s);
        }
      }
      return best;
    },
  ],
];
type Modifier = [string, string, (a: List) => List];
const mods: Modifier[] = [
  ["", "", (a) => a],
  [
    "Debounce",
    "First collapse each adjacent run of equal readings to a single value.",
    (a) => a.filter((x, i) => x !== a[i - 1]),
  ],
  [
    "Running total",
    "First replace each reading with the cumulative sum through that position.",
    (a) => a.map((_, i) => sum(a.slice(0, i + 1))),
  ],
  [
    "Velocity",
    "First replace every reading except the first by its change from the previous original reading. Keep the first.",
    (a) => a.map((x, i) => (i ? x - a[i - 1] : x)),
  ],
  [
    "Parity lanes",
    "First move even readings before odd readings, preserving order inside each group.",
    (a) => [...a.filter((n) => n % 2 === 0), ...a.filter((n) => n % 2 !== 0)],
  ],
  [
    "Window sum",
    "First replace each value by the sum of itself and up to two preceding original readings.",
    (a) => a.map((_, i) => sum(a.slice(Math.max(0, i - 2), i + 1))),
  ],
  [
    "Mirror fold",
    "First add each reading to its mirror value at the opposite end, keeping the original length.",
    (a) => a.map((x, i) => x + a[a.length - i - 1]),
  ],
  [
    "Compression",
    "First replace each value by its rank among distinct values, smallest rank 1.",
    (a) => {
      const sorted = [...new Set(a)].sort((x, y) => x - y);
      return a.map((n) => sorted.indexOf(n) + 1);
    },
  ],
  [
    "Neighbour maximum",
    "First replace each value with the maximum of itself and any immediate neighbours.",
    (a) => a.map((_, i) => Math.max(...a.slice(Math.max(0, i - 1), i + 2))),
  ],
  [
    "Zigzag",
    "First negate readings at odd indices, starting with index 1.",
    (a) => a.map((x, i) => (i % 2 ? -x : x)),
  ],
  [
    "Local median",
    "First replace interior values with the median of the original three-value neighbourhood. Keep endpoints unchanged.",
    (a) =>
      a.map((n, i) =>
        !i || i === a.length - 1 ? n : a.slice(i - 1, i + 2).sort((x, y) => x - y)[1],
      ),
  ],
  [
    "Residuals",
    "First subtract the floor of the array mean from each reading.",
    (a) => a.map((x) => x - Math.floor(sum(a) / a.length)),
  ],
  [
    "Frequency map",
    "First replace each value with its occurrence count in the original list.",
    (a) => a.map((x) => a.filter((n) => n === x).length),
  ],
];
export const problems = mods
  .flatMap(([label, prefix, transform], m) =>
    tasks.map(([name, topic, prompt, hint, reference], i) => ({
      slug: "p" + (m * tasks.length + i + 1),
      name: label ? label + " · " + name : name,
      topic,
      variant: label,
      level: Math.min(5, (i < 15 ? 1 : i < 27 ? 2 : 3) + (m === 0 ? 0 : m <= 5 ? 1 : 2)),
      prompt: prefix
        ? prefix + " Use the resulting list for the following task. " + prompt
        : prompt,
      hint: prefix ? prefix + " " + hint : hint,
      solve: (a: List) => reference(transform([...a])),
    })),
  )
  .filter(
    (p) =>
      !(
        /^(Compression|Frequency map)/.test(p.name) &&
        /(Cold fronts|Mirror pairs|Zero windows|Signal triangles)/.test(p.name)
      ),
  );
export const examples = [
  [4, -2, 4, 0, 5],
  [3, 3, -1, -1, 2, 1],
];
export function publicTask(p: (typeof problems)[number]) {
  return {
    slug: p.slug,
    name: p.name,
    level: p.level,
    topic: p.topic,
    variant: p.variant,
    prompt: p.prompt,
    examples: examples.map((input) => ({ input, expected: p.solve(input) })),
  };
}
export const hiddenInputs = [
  [0],
  [-7],
  [0, 0, 0, 0],
  [-3, -2, -1],
  [2, 1, 2, 1, 2],
  [-2, 3, 1, -3, 4, 0, -2, 3],
  [6, 5, 4, 3, 2, 1],
  [1, 0, 0, 3, 0, 8],
  [4, 1, 3, 2, 6, 0, 7, 8, 5, 9],
];
export function daily(now: Date) {
  return problems[Math.floor(now.getTime() / 86400000) % problems.length];
}
