export interface Link {
  /** Base name of its pictures in assets/. */
  id: string;
  label: string;
  href: string;
}

/** Dates are ISO calendar days, both inclusive. */
export interface Period {
  from: string;
  to: string;
}

export interface Day {
  date: string;
  count: number;
}

export interface Activity {
  days: Day[];
  /** Contributions in private repositories, already included in `days`. */
  private: number;
}

/** ASCII artwork written by scripts/build_portrait.py. */
export interface Portrait {
  columns: number;
  rows: string[];
  /** Brightness of each character, "0" to "8". */
  levels: string[];
  /** First and last column covered by the person on each row. */
  head: Array<[number, number] | null>;
}
