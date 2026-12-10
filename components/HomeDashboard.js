"use client";

import AppLink from "./AppLink";
import { useEffect, useMemo, useState } from "react";
import { getCalculations, subscribeToCalculations } from "@/lib/storage";
import { getExpenses, subscribeToExpenses } from "@/lib/expenses";
import { getProfile, subscribeToProfile } from "@/lib/profile";
import { formatDateTime, formatNaira, toNumber } from "@/lib/format";
import InstallAppButton from "./InstallAppButton";
import {
  ArrowRightIcon,
  CalculatorIcon,
  ChartIcon,
  PlusIcon,
  ReceiptIcon,
  TrendUpIcon,
  WalletIcon,
} from "./Icons";

const DAY_MS = 24 * 60 * 60 * 1000;

function dateKey(date) {
  return date.toLocaleDateString("en-CA");
}

export default function HomeDashboard() {
  const [records, setRecords] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [profile, setProfile] = useState({ businessName: "" });
  const [today, setToday] = useState(null);

  useEffect(() => {
    const refresh = () => {
      setRecords(getCalculations());
      setExpenses(getExpenses());
      setProfile(getProfile());
      setToday(new Date());
    };
    refresh();
    const unsubscribeRecords = subscribeToCalculations(refresh);
    const unsubscribeExpenses = subscribeToExpenses(refresh);
    const unsubscribeProfile = subscribeToProfile(refresh);
    return () => {
      unsubscribeRecords();
      unsubscribeExpenses();
      unsubscribeProfile();
    };
  }, []);

  const totals = useMemo(() => {
    const revenue = records.reduce(
      (sum, record) => sum + toNumber(record.totalRevenue),
      0,
    );
    const salesExpenses = records.reduce(
      (sum, record) => sum + toNumber(record.totalExpenses),
      0,
    );
    const separateExpenses = expenses.reduce(
      (sum, expense) => sum + toNumber(expense.amount),
      0,
    );
    return {
      revenue,
      expenses: salesExpenses + separateExpenses,
      profit:
        records.reduce((sum, record) => sum + toNumber(record.netProfit), 0) -
        separateExpenses,
      transactions: records.length + expenses.length,
      separateExpenses,
    };
  }, [records, expenses]);

  const weekly = useMemo(() => {
    if (!today) return [];
    const start = new Date(today);
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - 6);
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(start.getTime() + index * DAY_MS);
      const key = dateKey(date);
      const sales = records
        .filter((record) => dateKey(new Date(record.createdAt)) === key)
        .reduce((sum, record) => sum + toNumber(record.totalRevenue), 0);
      const costs = expenses
        .filter((expense) => expense.date === key)
        .reduce((sum, expense) => sum + toNumber(expense.amount), 0);
      return {
        key,
        label: new Intl.DateTimeFormat("en-NG", { weekday: "short" }).format(
          date,
        ),
        sales,
        profit:
          records
            .filter((record) => dateKey(new Date(record.createdAt)) === key)
            .reduce((sum, record) => sum + toNumber(record.netProfit), 0) -
          costs,
      };
    });
  }, [records, expenses, today]);

  const chartMax = Math.max(...weekly.map((day) => day.sales), 1);
  const activities = useMemo(
    () =>
      [
        ...records.map((record) => ({
          id: `record-${record.id}`,
          label: record.productName,
          detail: "Profit calculation",
          amount: toNumber(record.netProfit),
          date: record.createdAt,
          href: "/records",
        })),
        ...expenses.map((expense) => ({
          id: `expense-${expense.id}`,
          label: expense.description,
          detail: `${expense.category} expense`,
          amount: -toNumber(expense.amount),
          date: expense.createdAt || expense.date,
          href: "/expenses",
        })),
      ]
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 5),
    [records, expenses],
  );

  return (
    <section className="dashboard-page page-section">
      <div className="container">
        <div className="dashboard-welcome">
          <div>
            <span className="eyebrow">Business overview</span>
            <h1>
              {profile.businessName
                ? `Hello, ${profile.businessName}`
                : "Your business at a glance"}
            </h1>
            <p>
              A clear picture of your saved sales and expenses on this device.
            </p>
          </div>
          <div className="dashboard-actions">
            <AppLink href="/calculator" className="btn btn-primary">
              <PlusIcon />
              New calculation
            </AppLink>
            <AppLink href="/expenses" className="btn btn-ghost">
              <WalletIcon />
              Add expense
            </AppLink>
          </div>
        </div>

        <div className="dashboard-stats">
          <article className="dashboard-stat">
            <span className="dashboard-stat-icon">
              <TrendUpIcon />
            </span>
            <span>Total sales recorded</span>
            <strong>{formatNaira(totals.revenue)}</strong>
            <small>From {records.length} saved calculations</small>
          </article>
          <article className="dashboard-stat">
            <span className="dashboard-stat-icon">
              <WalletIcon />
            </span>
            <span>Total expenses</span>
            <strong>{formatNaira(totals.expenses)}</strong>
            <small>Sale costs and separate expenses</small>
          </article>
          <article className="dashboard-stat">
            <span className="dashboard-stat-icon">
              <ChartIcon />
            </span>
            <span>Net profit</span>
            <strong className={totals.profit < 0 ? "text-negative" : "text-positive"}>
              {formatNaira(totals.profit)}
            </strong>
            <small>After recorded business expenses</small>
          </article>
          <article className="dashboard-stat">
            <span className="dashboard-stat-icon">
              <ReceiptIcon />
            </span>
            <span>Transactions</span>
            <strong>{totals.transactions}</strong>
            <small>Calculations and expenses saved</small>
          </article>
        </div>

        <div className="dashboard-content-grid">
          <section className="dashboard-card performance-card">
            <div className="dashboard-section-head">
              <div>
                <h2>Sales this week</h2>
                <p>Sales from calculations you saved over the last 7 days.</p>
              </div>
              <ChartIcon />
            </div>
            <div
              className="sales-chart"
              role="img"
              aria-label={`Daily sales for the last seven days. Total ${formatNaira(weekly.reduce((sum, day) => sum + day.sales, 0))}.`}
            >
              {weekly.map((day) => (
                <div className="sales-chart-column" key={day.key}>
                  <span className="sales-chart-value">
                    {day.sales ? formatNaira(day.sales) : "—"}
                  </span>
                  <div className="sales-chart-track">
                    <span
                      className="sales-chart-bar"
                      style={{
                        height: `${day.sales ? Math.max(8, (day.sales / chartMax) * 100) : 0}%`,
                      }}
                    />
                  </div>
                  <span className="sales-chart-label">{day.label}</span>
                </div>
              ))}
            </div>
            {records.length === 0 ? (
              <p className="dashboard-empty-hint">
                Save a calculation to begin seeing your sales activity here.
              </p>
            ) : null}
          </section>

          <section className="dashboard-card activity-card">
            <div className="dashboard-section-head">
              <div>
                <h2>Recent activity</h2>
                <p>Your latest saved records and expenses.</p>
              </div>
              <ReceiptIcon />
            </div>
            {activities.length ? (
              <ul className="activity-list">
                {activities.map((activity) => (
                  <li key={activity.id}>
                    <AppLink href={activity.href} className="activity-link">
                      <span className="activity-marker">
                        {activity.amount < 0 ? <WalletIcon /> : <ReceiptIcon />}
                      </span>
                      <span className="activity-copy">
                        <strong>{activity.label}</strong>
                        <small>
                          {activity.detail} · {formatDateTime(activity.date)}
                        </small>
                      </span>
                      <span
                        className={
                          activity.amount < 0 ? "text-negative" : "text-positive"
                        }
                      >
                        {formatNaira(activity.amount)}
                      </span>
                    </AppLink>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="dashboard-empty">
                <p>Your saved business activity will appear here.</p>
                <AppLink href="/calculator" className="dashboard-text-link">
                  Make your first calculation <ArrowRightIcon />
                </AppLink>
              </div>
            )}
          </section>
        </div>

        <div className="dashboard-bottom">
          <section className="dashboard-card performance-summary">
            <span className="dashboard-stat-icon">
              <ChartIcon />
            </span>
            <div>
              <h2>Business performance</h2>
              <p>
                {totals.transactions
                  ? `You have saved ${totals.transactions} ${totals.transactions === 1 ? "calculation" : "calculations"} with ${formatNaira(totals.profit)} net profit after separately recorded expenses.`
                  : "Save your first profit calculation to see a summary based on your real business figures."}
              </p>
            </div>
            <AppLink href="/records" className="dashboard-text-link">
              View records <ArrowRightIcon />
            </AppLink>
          </section>
          <section className="dashboard-card install-card">
            <div>
              <h2>Take Business Record with you</h2>
              <p>Install it for a full-screen app experience on your device.</p>
            </div>
            <InstallAppButton />
          </section>
        </div>
      </div>
    </section>
  );
}
