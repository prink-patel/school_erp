export function hasAvailableSeat(vehicleCapacity: number, activeAllocations: number): boolean {
  return activeAllocations < vehicleCapacity;
}
