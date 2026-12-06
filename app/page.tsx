import Link from "next/link";

export default function Welcome() {
  return (
    <main className="flex min-h-screen flex-col justify-between p-6">
      <h1 className="pt-4 text-2xl font-bold text-primary">TaleemCycle</h1>
      <div>
        <p className="text-xs font-semibold tracking-widest text-primary">
          A SMARTER WAY TO STUDENT
        </p>
        <h2 className="mt-2 text-4xl font-extrabold leading-tight">
          Big ambitions.
          <br />
          <span className="text-primary">Smaller footprints.</span>
        </h2>
        <p className="mt-3 text-muted">
          Buy, sell, exchange or donate study essentials. Good for your budget.
          Better for the planet.
        </p>
      </div>
      <div className="text-center">
        <Link
          href="/register"
          className="block rounded-2xl bg-primary p-4 font-semibold text-white"
        >
          Get started →
        </Link>
        <p className="mt-4 text-sm text-muted">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-primary">
            Log in
          </Link>
        </p>
        <p className="mt-3 text-xs text-muted">
          Exclusively for university students
        </p>
      </div>
    </main>
  );
}