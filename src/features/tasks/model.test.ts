import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
   compareTasks, dueInfo, dueLabel, fromDateInputValue, matchesFilter, parseFilter, summarize, toDateInputValue,
   type TaskLike,
} from './model'

// "Now" is mid-afternoon on Wed 16 Dec 2026 (local time); due dates are local midnights of a day.
const now = new Date(2026, 11, 16, 15, 30)
const day = (d: number) => new Date(2026, 11, d)

describe('dueInfo', () => {
   it('treats a task due today as due, not overdue', () => {
      assert.deepEqual(dueInfo(day(16), now), { kind: 'today', days: 0 })
   })
   it('counts calendar days, not 24-hour blocks', () => {
      assert.deepEqual(dueInfo(day(15), now), { kind: 'overdue', days: -1 })
      assert.deepEqual(dueInfo(day(17), now), { kind: 'soon', days: 1 })
   })
   it('splits the next week from later dates', () => {
      assert.equal(dueInfo(day(23), now).kind, 'soon')
      assert.equal(dueInfo(day(24), now).kind, 'later')
   })
   it('accepts ISO strings and no date', () => {
      assert.equal(dueInfo(day(10).toISOString(), now).kind, 'overdue')
      assert.equal(dueInfo(null, now).kind, 'none')
   })
})

describe('dueLabel', () => {
   it('reads naturally', () => {
      assert.equal(dueLabel(day(16), now), 'Due today')
      assert.equal(dueLabel(day(17), now), 'Due tomorrow')
      assert.equal(dueLabel(day(15), now), 'Overdue since yesterday')
      assert.equal(dueLabel(day(13), now), 'Overdue by 3 days')
      assert.equal(dueLabel(day(30), now), 'Due 30 Dec 2026')
      assert.equal(dueLabel(null, now), 'No due date')
   })
})

describe('date input values', () => {
   it('round-trips a local day', () => {
      assert.equal(toDateInputValue(day(5)), '2026-12-05')
      assert.equal(fromDateInputValue('2026-12-05')?.getTime(), day(5).getTime())
   })
   it('rejects empty and malformed values', () => {
      assert.equal(fromDateInputValue(''), null)
      assert.equal(fromDateInputValue('05.12.2026'), null)
      assert.equal(toDateInputValue(null), '')
   })
})

describe('summarize', () => {
   const task = (id: string, over: Partial<TaskLike>): TaskLike => ({
      id, title: id, status: 'PENDING', priority: 'MEDIUM', dueDate: null, teamId: null, ...over,
   })
   const tasks = [
      task('late-low', { dueDate: day(14), priority: 'LOW' }),
      task('late-high', { dueDate: day(14), priority: 'HIGH' }),
      task('today', { dueDate: day(16), status: 'IN_PROGRESS' }),
      task('next-week', { dueDate: day(22) }),
      task('far', { dueDate: day(31) }),
      task('done-late', { dueDate: day(1), status: 'COMPLETED' }),
      task('no-date', { priority: 'HIGH' }),
   ]
   const s = summarize(tasks, now)

   it('counts open, completed and due groups; completed tasks are never overdue', () => {
      assert.equal(s.total, 7)
      assert.equal(s.completed, 1)
      assert.equal(s.open, 6)
      assert.equal(s.overdue, 2)
      assert.equal(s.dueToday, 1)
      assert.equal(s.dueThisWeek, 2)
   })
   it('breaks down by status and priority', () => {
      assert.deepEqual(s.byStatus, { PENDING: 5, IN_PROGRESS: 1, COMPLETED: 1 })
      assert.deepEqual(s.byPriority, { LOW: 1, MEDIUM: 4, HIGH: 2 })
   })
   it('lists what needs attention, most urgent first, high priority before low on the same day', () => {
      assert.deepEqual(s.attention.map((t) => t.id), ['late-high', 'late-low', 'today', 'next-week'])
   })
})

describe('filters', () => {
   it('falls back to all for unknown values', () => {
      assert.equal(parseFilter('in-progress'), 'in-progress')
      assert.equal(parseFilter('IN_PROGRESS'), 'all')
      assert.equal(parseFilter(undefined), 'all')
      assert.equal(parseFilter(['high']), 'all')
   })
   it('matches status and priority, treating missing values as the defaults', () => {
      const t = { status: null, priority: null }
      assert.equal(matchesFilter(t, 'pending'), true)
      assert.equal(matchesFilter(t, 'medium'), true)
      assert.equal(matchesFilter(t, 'completed'), false)
      assert.equal(matchesFilter({ status: 'IN_PROGRESS', priority: 'HIGH' }, 'high'), true)
      assert.equal(matchesFilter({ status: 'IN_PROGRESS', priority: 'HIGH' }, 'low'), false)
   })
})

describe('compareTasks', () => {
   const t = (id: string, over: Partial<TaskLike>): TaskLike => ({
      id, title: id, status: 'PENDING', priority: 'MEDIUM', dueDate: null, teamId: null, ...over,
   })
   it('orders open before done, then by due date, then priority, then title', () => {
      const list = [
         t('done-early', { status: 'COMPLETED', dueDate: day(1) }),
         t('b-no-date', {}),
         t('a-no-date', {}),
         t('later', { dueDate: day(20) }),
         t('soon-low', { dueDate: day(17), priority: 'LOW' }),
         t('soon-high', { dueDate: day(17), priority: 'HIGH' }),
      ]
      assert.deepEqual([...list].sort(compareTasks).map((x) => x.id), [
         'soon-high', 'soon-low', 'later', 'a-no-date', 'b-no-date', 'done-early',
      ])
   })
})
