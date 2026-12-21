import { BedDouble, BookOpen, CodeXml, Droplet, Footprints, Guitar, MicVocal, type LucideIcon } from "lucide-react";
import type { RoomtoneState } from "./store";
import type { Category } from "./types";

export type QuickLog = {
  id: string;
  label: string;
  category: Category;
  icon: LucideIcon;
  run: (s: RoomtoneState) => void;
};

export const QUICK_LOGS: QuickLog[] = [
  { id: "guitar", label: "Guitar, 15 min", category: "guitar", icon: Guitar, run: (s) => s.logActivity({ type: "guitar", minutes: 15 }) },
  { id: "singing", label: "Singing, 10 min", category: "guitar", icon: MicVocal, run: (s) => s.logActivity({ type: "singing", minutes: 10 }) },
  { id: "code", label: "Deep work, 25 min", category: "code", icon: CodeXml, run: (s) => s.logActivity({ type: "coding", minutes: 25 }) },
  {
    id: "read",
    label: "Read 10 pages",
    category: "reading",
    icon: BookOpen,
    run: (s) => {
      const book = s.books.find((b) => b.status === "reading");
      if (book) s.readPages(book.id, 10);
      else s.logActivity({ type: "reading", value: 10 });
    },
  },
  { id: "water", label: "A glass of water", category: "life", icon: Droplet, run: (s) => s.logActivity({ type: "water", value: 1 }) },
  { id: "walk", label: "Walk, 15 min", category: "life", icon: Footprints, run: (s) => s.logActivity({ type: "walk", minutes: 15 }) },
  { id: "sleep", label: "Slept 7½ hours", category: "life", icon: BedDouble, run: (s) => s.logActivity({ type: "sleep", value: 7.5 }) },
];
