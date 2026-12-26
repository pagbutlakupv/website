import type { CollectionBeforeDeleteHook } from 'payload'

import { sql } from '@payloadcms/db-postgres'

/**
 * Removes a person's credits from all content, including drafts, versions, and search.
 * The foreign key would only empty the person, leaving invalid rows that block later edits.
 * Uses SQL because updating through Payload would publish any pending draft changes.
 */
export const removeCredits: CollectionBeforeDeleteHook = async ({ id, req }) => {
  const { db } = req.payload
  const transactionId = await req.transactionID
  const session = transactionId ? db.sessions?.[transactionId] : undefined
  const connection = (session?.db as typeof db.drizzle | undefined) ?? db.drizzle
  const creditTables = Object.keys(db.tables).filter((name) => name.endsWith('_credits'))

  for (const table of creditTables) {
    await connection.execute(sql`DELETE FROM ${sql.identifier(table)} WHERE person_id = ${id}`)
  }
}
