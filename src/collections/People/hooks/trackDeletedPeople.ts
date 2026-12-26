import type { CollectionBeforeOperationHook } from 'payload'

/**
 * Records everyone a delete targets before any are removed.
 * Bulk deletes run `beforeDelete` for each person in parallel, so those hooks can't see each other.
 */
export const trackDeletedPeople: CollectionBeforeOperationHook<'people'> = async ({
  args,
  operation,
  req,
}) => {
  if (operation !== 'delete') return

  // Replaced rather than mutated, since callers can share one context between operations
  req.context = { ...req.context, deletedPersonIds: await getTargetedIds({ args, req }) }
}

const getTargetedIds = async ({
  args,
  req,
}: Pick<Parameters<CollectionBeforeOperationHook<'people'>>[0], 'args' | 'req'>): Promise<
  string[]
> => {
  if ('id' in args && args.id) return [String(args.id)]
  if (!('where' in args) || !args.where) return []

  const { docs } = await req.payload.find({
    collection: 'people',
    depth: 0,
    pagination: false,
    req,
    select: {},
    where: args.where,
  })

  return docs.map(({ id }) => String(id))
}
