import { z } from "zod";
export const languages = [
  "javascript",
  "python",
  "java",
  "cpp",
  "c",
  "go",
  "typescript",
] as const;
export type Language = (typeof languages)[number];
export const language = z.enum(languages);
export const source = z
  .string()
  .min(1)
  .max(16000)
  .refine((s) => !s.includes("\0"));
export const input = z.array(z.int().min(-100).max(100)).min(1).max(80);
export const tiers = ["Surface", "Core", "Abyss", "Singularity", "Stratum Zero"];
export type Card = { id: number; prompt: string; choices: number[] };
export type Battle = {
  code: string;
  mode: string;
  state: "waiting" | "live" | "finished";
  mine: number;
  theirs: number;
  done: number;
  otherDone: number;
  remaining: number;
  card: Card | null;
  outcome?: string;
};
export type Review = { correct: boolean; why: string; answer: number; points: number };
export const tracks = [
  [
    "Data structures",
    "Model a stack as last in, first out. A queue serves the oldest entry first. Track indices separately from counts.",
  ],
  [
    "Algorithms",
    "Count how many times each operation runs. Binary search halves the range. A nested loop multiplies the iteration counts.",
  ],
  [
    "Python",
    "A slice includes its start and excludes its stop. The // operator rounds down. Repetition copies the sequence.",
  ],
  [
    "JavaScript",
    "Follow operator precedence. The remainder operator runs before addition. A map keeps the length and filter can shrink it.",
  ],
  [
    "SQL",
    "A cross join pairs every row with every other row. COUNT(column) skips NULL. LIMIT caps the rows after OFFSET.",
  ],
  [
    "Networks",
    "Each host bit doubles an IPv4 block. There are eight bits per byte. End-to-end delays add along a path.",
  ],
  [
    "Operating systems",
    "FCFS runs jobs in arrival order. A page covers one fixed block. Round up to include the last partial page.",
  ],
  [
    "Computer architecture",
    "Address lines encode powers of two. Count complete words by division. A cache hit saves a memory access.",
  ],
  [
    "Cloud systems",
    "Multiply instance count by time for compute usage. Replicas duplicate storage. Capacity must cover peak load.",
  ],
  [
    "Machine learning",
    "Keep rows and features separate. Each dense output has one weight per input and one bias. A batch can be partial.",
  ],
  [
    "Aptitude",
    "Use the original amount as the base of a percentage. Distance equals speed times time. Sort values before finding the median.",
  ],
  [
    "Graphs",
    "Each edge in an undirected graph contributes two to the degree sum. A tree has one fewer edge than vertices. A path with k edges visits k + 1 distinct vertices if it is simple.",
  ],
];
export const perTrack = 270;
export const trackCount = perTrack * tracks.length;
export const xp = [25, 50, 80, 120, 180];
export const rankNames = [
  "Initiate",
  "Explorer",
  "Operator",
  "Specialist",
  "Architect",
  "Master",
  "Grandmaster",
  "Abyss Lord",
  "Zero Prime",
];
export const cutoffs = [0, 500, 1500, 3500, 7000, 15000, 30000, 60000, 100000];
export const day = (d: Date) => d.toISOString().slice(0, 10);
export function progression(points: number, dates: string[], now: Date) {
  const rank = cutoffs.filter((n) => points >= n).length - 1;
  const recent = Array.from({ length: 84 }, (_, i) =>
    day(new Date(now.getTime() - i * 86400000)),
  );
  const days = new Set(dates);
  let streak = 0;
  for (
    let t = days.has(recent[0]) ? 0 : 1;
    days.has(day(new Date(now.getTime() - t * 86400000)));
    t++
  )
    streak++;
  const next = cutoffs[rank + 1];
  return {
    rank: rankNames[rank],
    next,
    points,
    streak,
    percent: next ? Math.floor((100 * (points - cutoffs[rank])) / (next - cutoffs[rank])) : 100,
    activity: recent.reverse().map((date) => ({ date, active: days.has(date) })),
  };
}
export const starters: Record<Language, string> = {
  javascript: "function solve(a) {\n  // Return a single integer.\n  return 0;\n}\n",
  python:
    "def solve(a):\n    return 0\n\nfor _ in range(int(input())):\n    print(solve(list(map(int, input().split()))[1:]))",
  c: '#include <stdio.h>\nint solve(int *a,int n){return 0;}\nint main(){int t,n,a[80];scanf("%d",&t);while(t--){scanf("%d",&n);for(int i=0;i<n;i++)scanf("%d",&a[i]);printf("%d\\n",solve(a,n));}}',
  cpp: "#include <iostream>\n#include <vector>\nusing namespace std;\nint solve(vector<int> a){return 0;}\nint main(){int t,n;cin>>t;while(t--){cin>>n;vector<int>a(n);for(auto &v:a)cin>>v;cout<<solve(a)<<endl;}}",
  java: "import java.util.*;\npublic class Main {\n static int solve(int[] a){return 0;}\n public static void main(String[] args){ Scanner s=new Scanner(System.in); int t=s.nextInt();while(t-->0){int[] a=new int[s.nextInt()];for(int i=0;i<a.length;i++)a[i]=s.nextInt();System.out.println(solve(a));}}\n}",
  go: 'package main\nimport "fmt"\nfunc solve(a []int) int { return 0 }\nfunc main(){var t,n int;fmt.Scan(&t);for ;t>0;t--{fmt.Scan(&n);a:=make([]int,n);for i:=range a{fmt.Scan(&a[i])};fmt.Println(solve(a))}}',
  typescript:
    "declare const require: (s:string)=>any;\nfunction solve(a:number[]):number { return 0; }\nconst lines:string[]=require('fs').readFileSync(0,'utf8').trim().split('\\n');\nfor(const line of lines.slice(1)) console.log(solve(line.split(' ').map(Number).slice(1)));",
};
export type Problem = {
  slug: string;
  name: string;
  level: number;
  topic: string;
  variant: string;
  prompt: string;
  examples: { input: number[]; expected: number }[];
};
export type Verdict = {
  verdict: string;
  passed: number;
  total: number;
  ms: number;
  memory?: number;
  detail?: string;
  cases: { input: number[]; expected: number; actual: number | null }[];
};
