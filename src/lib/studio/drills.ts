import { perTrack, type Card } from "./common";
type Drill = [string, number, string];
export function drill(id: number, seed = 0) {
  const group = Math.floor(id / perTrack),
    n = Math.floor((id % perTrack) / 3) + seed;
  const a = n + 9,
    b = 2 + (n % 7),
    c = 1 + (Math.floor(n / 10) % 9),
    p = 2 + (n % 9);
  const bank: Drill[][] = [
    [
      [
        `Push the integers 1 through ${a} in order, then pop ${b} times. Which value is on top?`,
        a - b,
        "The largest values leave first. Subtract the number removed from the original top.",
      ],
      [
        `A FIFO queue holds tickets ${a} to ${a + 15} in order. Serve ${b}. Which ticket is next?`,
        a + b,
        "The first ticket advances by one for each customer served.",
      ],
      [
        `A zero-based binary heap has ${a + 1} entries. What is the parent index of the last entry?`,
        Math.floor((a - 1) / 2),
        "The last index is size − 1. Its parent is floor((index − 1) / 2).",
      ],
    ],
    [
      [
        `How many unordered pairs of distinct indices can be checked in an array of length ${a}?`,
        (a * (a - 1)) / 2,
        "Each index can pair with n − 1 others. Divide by two to avoid double counting.",
      ],
      [
        `A sorted interval of ${a * 2 ** b} items is cut exactly in half ${b} times. How many remain?`,
        a,
        "Divide by two once per step.",
      ],
      [
        `A loop runs ${a} times. The inner loop always runs ${b} times. How many inner visits?`,
        a * b,
        "Multiply the loop bounds.",
      ],
    ],
    [
      [
        `Python 3 · len(list(range(${b}, ${a}, 2)))`,
        Math.ceil((a - b) / 2),
        "The stop is exclusive. Round the length of the interval divided by two up.",
      ],
      [
        `Python 3 · -${a} // ${b}`,
        Math.floor(-a / b),
        "Floor division rounds towards negative infinity.",
      ],
      [
        `Python 3 · len([${b}] * ${a} + [0, 1])`,
        a + 2,
        "The one-item list repeats a times before two elements are appended.",
      ],
    ],
    [
      [
        `JavaScript · ${a} + ${b * 7} % ${b + 1}`,
        a + ((b * 7) % (b + 1)),
        "Take the remainder before adding.",
      ],
      [
        `JavaScript · Array(${a}).fill(1).slice(${b}, -1).length`,
        a - b - 1,
        "The last element and the first k elements are excluded.",
      ],
      [
        `JavaScript · [${a}, ${b}, ${c}].reduce((s,x) => s + 2*x, 1)`,
        1 + 2 * (a + b + c),
        "Start at 1 and add each doubled element.",
      ],
    ],
    [
      [
        `Tables have ${a} and ${b} rows. How many rows does their CROSS JOIN return?`,
        a * b,
        "Every pair of rows appears once.",
      ],
      [
        `Of ${a} rows, ${b} have NULL in score. What is COUNT(score)?`,
        a - b,
        "COUNT of a column ignores NULL values.",
      ],
      [
        `A query matches ${a} rows. How many are returned by LIMIT ${a - c} OFFSET ${b}?`,
        Math.min(a - c, a - b),
        "Skip the offset and take at most the specified limit.",
      ],
    ],
    [
      [
        `A network has ${a} separate IPv4 / ${32 - b} blocks. How many total addresses, including reserved ones?`,
        a * 2 ** b,
        "Each block has 2 raised to the number of host bits addresses.",
      ],
      [`Convert ${a} bytes to bits.`, 8 * a, "One byte contains eight bits."],
      [
        `A packet crosses ${b} links of ${a} ms each. Add ${c} ms total processing. One-way delay in ms?`,
        a * b + c,
        "Sum transmission delays and add processing once.",
      ],
    ],
    [
      [
        `Three jobs arrive together with FCFS order and durations ${a}, ${b}, ${c} ms. How long does the last wait in ms?`,
        a + b,
        "The final job waits for both earlier jobs.",
      ],
      [
        `A process occupies ${a} KiB. Pages are ${2 ** c} KiB. How many pages are needed?`,
        Math.ceil(a / 2 ** c),
        "Divide by page size and round up.",
      ],
      [
        `A job needs ${a} ms of CPU time with a quantum of ${b} ms. How many time slices does it use?`,
        Math.ceil(a / b),
        "Count a final partial slice.",
      ],
    ],
    [
      [
        `There are ${a} banks with ${b} binary address lines each. Total addressable cells?`,
        a * 2 ** b,
        "Each bank has 2 raised to the address width cells.",
      ],
      [
        `How many complete 32-bit words fit in ${a} bytes?`,
        Math.floor(a / 4),
        "Each word takes four bytes. Ignore the leftover bytes.",
      ],
      [
        `There are ${a} reads and ${b} cache misses. How many hits?`,
        a - b,
        "A read is either a hit or a miss.",
      ],
    ],
    [
      [
        `Run ${a} instances for ${b} hours each. Total instance hours?`,
        a * b,
        "Add the hours of all instances.",
      ],
      [
        `Store ${a} GB with ${b} additional copies. Total GB?`,
        a * (b + 1),
        "Include the original alongside the replicas.",
      ],
      [
        `Peak demand is ${a * 10} requests/s. Each worker handles ${b * 3}/s. Minimum workers?`,
        Math.ceil((a * 10) / (b * 3)),
        "Round up demand divided by worker capacity.",
      ],
    ],
    [
      [
        `A dense layer maps ${a} inputs to ${b} outputs with biases. Trainable parameter count?`,
        (a + 1) * b,
        "Add one bias per output to the weight count.",
      ],
      [
        `Train on ${a * 3} samples with batches of ${b}. Include a partial final batch. Steps per epoch?`,
        Math.ceil((a * 3) / b),
        "Divide sample count by batch size, rounding up.",
      ],
      [
        `A dataset has ${a} samples, ${b} features and one label per sample. How many feature values?`,
        a * b,
        "Exclude the labels and multiply samples by features.",
      ],
    ],
    [
      [
        `Increase ${a * 100} by ${b}%. What is the result?`,
        a * (100 + b),
        "Multiply the base by (100 + percentage) / 100.",
      ],
      [
        `Travel at ${a} km/h for ${b} hours. Distance in km?`,
        a * b,
        "Multiply speed by elapsed time.",
      ],
      [
        `Find the median of ${a + b}, ${a - c}, ${a}, ${a + 12}, ${a - 12}.`,
        a,
        "Sort the five numbers and choose the third.",
      ],
    ],
    [
      [
        `An undirected graph has ${a} edges. What is the degree sum?`,
        2 * a,
        "Count both endpoints of every edge.",
      ],
      [
        `A tree has ${a} vertices. How many edges?`,
        a - 1,
        "Each vertex except the root has exactly one parent edge.",
      ],
      [
        `A simple path has ${a} edges. How many vertices does it visit?`,
        a + 1,
        "Include the starting vertex and one more for every edge.",
      ],
    ],
  ];
  const [prompt, answer, why] = bank[group][id % 3];
  const choices = [answer - b, answer + (a % 2 ? 1 : -1), answer + p + 1];
  choices.splice((a * 7 + b * 13 + id * 3 + c) % 4, 0, answer);
  const card: Card = { id, prompt, choices };
  return { card, answer, why };
}
