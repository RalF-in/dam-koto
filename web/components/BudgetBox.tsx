import { dict, type Lang } from "@/lib/i18n";

/** A plain GET form, so a budget lives in the URL and can be shared: /p/...?budget=800#similar */
export default function BudgetBox({ lang, budget, action }: { lang: Lang; budget?: number | null; action: string }) {
  const t = dict(lang);
  return (
    <form className="budget" action={`${action}#similar`} method="get">
      <label htmlFor="budget">{t.budgetLabel}</label>
      <input id="budget" name="budget" type="number" inputMode="numeric" min={1} step={1} placeholder="৳" defaultValue={budget ?? ""} />
      <button className="chip lift" type="submit">{t.budgetGo}</button>
    </form>
  );
}
