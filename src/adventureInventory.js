export const emptyInventory = () => ({items:{}, receipts:[], uses:[]})

// A source can grant its item once, even after consumption. Permanent entries
// can be exported to a profile ledger when collections ship.
export function collect(inventory, catalog, id, source, quantity=1) {
  const definition=catalog[id]
  const count=inventory.items[id]?.quantity ?? 0
  if (!definition?.name || !source || inventory.receipts.includes(source) ||
      !Number.isSafeInteger(quantity) || quantity<1 || count+quantity>definition.limit) return false
  inventory.items[id]={...definition,id,quantity:count+quantity}
  inventory.receipts.push(source)
  return true
}

export function consume(inventory,id,trigger,eventId) {
  const item=inventory.items[id]
  if (!item?.quantity || item.use!==trigger || !eventId || inventory.uses.some(u=>u.eventId===eventId)) return false
  if(item.consume!==false) item.quantity--
  inventory.uses.push({id,eventId,trigger})
  return true
}
