// Applies the open migrations in src/drizzle. Runs in production before the app starts
// (Dockerfile.prod) and by hand with `npm run db:migrate`. All or nothing: one transaction.
import 'dotenv/config'
import { drizzle } from 'drizzle-orm/postgres-js'
import { readMigrationFiles } from 'drizzle-orm/migrator'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'

const FOLDER = { migrationsFolder: 'src/drizzle' }
// Databases set up with `drizzle-kit push` (production, until December 2026) have the tables of
// 0000-0002, but the history ends earlier (production: at 0001) or is empty. `when` of 0002_bored_unus in meta/_journal.json:
const BASELINE = 1797182319292

const sql = postgres(process.env.DATABASE_URL, { max: 1, onnotice: () => {} })

/** Records the missing ones of 0000-0002 as applied when their tables are already there. */
const adoptPushedDatabase = () =>
   sql.begin(async (tx) => {
      // The last column of 0002. Without it this is an empty or unknown database: leave it to migrate().
      const [column] = await tx`
         select 1 from information_schema.columns
         where table_schema = 'public' and table_name = 'users' and column_name = 'visible'`
      if (!column) return
      await tx`create schema if not exists drizzle`
      await tx`create table if not exists drizzle.__drizzle_migrations (id serial primary key, hash text not null, created_at bigint)`
      const [{ last }] = await tx`select coalesce(max(created_at), 0) as last from drizzle.__drizzle_migrations`
      if (Number(last) >= BASELINE) return
      for (const { hash, folderMillis } of readMigrationFiles(FOLDER)) {
         if (folderMillis <= Number(last) || folderMillis > BASELINE) continue
         await tx`insert into drizzle.__drizzle_migrations (hash, created_at) values (${hash}, ${folderMillis})`
      }
      console.log('Migrations: existing database adopted')
   })

try {
   await adoptPushedDatabase()
   await migrate(drizzle(sql), FOLDER)
   console.log('Migrations: up to date')
} catch (error) {
   console.error('Migrations failed, nothing was changed:', error)
   process.exitCode = 1
} finally {
   await sql.end()
}
