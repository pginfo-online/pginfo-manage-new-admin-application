'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-client';
import { useAuth } from '@/lib/auth-context';
import { formatPaise } from '@/lib/formatters';
import { toast } from '@/lib/toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { StatusBadge, Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/ui/card';
import { PaginationControls } from '@/components/feedback/pagination-controls';
import { EmptyState, ForbiddenState } from '@/components/feedback/empty-state';
import { ErrorPanel } from '@/components/feedback/error-panel';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Search,
  Bed as BedIcon,
  Home,
  Settings2,
  RefreshCw,
  AlertTriangle,
  Info,
} from 'lucide-react';
import type { PaginatedResponse } from '@/types/api';
import type {
  AdminRoomItem,
  AdminBedItem,
  RoomStatus,
  BedStatus,
} from '@/types/models';

export default function InventoryPage() {
  const { hasPermission } = useAuth();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<'rooms' | 'beds'>('rooms');

  // Table states
  const [roomPage, setRoomPage] = useState(1);
  const [bedPage, setBedPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');

  // Status Filter
  const [roomStatusFilter, setRoomStatusFilter] = useState<RoomStatus | 'all'>('all');
  const [bedStatusFilter, setBedStatusFilter] = useState<BedStatus | 'all'>('all');

  // Edit Modals
  const [editingRoom, setEditingRoom] = useState<AdminRoomItem | null>(null);
  const [nextRoomStatus, setNextRoomStatus] = useState<RoomStatus>('AVAILABLE');
  const [editingBed, setEditingBed] = useState<AdminBedItem | null>(null);
  const [nextBedStatus, setNextBedStatus] = useState<BedStatus>('AVAILABLE');
  const [mutationReason, setMutationReason] = useState('');
  const [mutationError, setMutationError] = useState<string | null>(null);

  // Queries
  const roomParams = {
    page: roomPage,
    limit,
    search: search || undefined,
    roomStatus: roomStatusFilter === 'all' ? undefined : roomStatusFilter,
  };

  const bedParams = {
    page: bedPage,
    limit,
    search: search || undefined,
    bedStatus: bedStatusFilter === 'all' ? undefined : bedStatusFilter,
  };

  const {
    data: roomsData,
    isLoading: isLoadingRooms,
    error: roomsError,
    refetch: refetchRooms,
    isFetching: isFetchingRooms,
  } = useQuery({
    queryKey: queryKeys.inventory.rooms(roomParams),
    queryFn: () =>
      apiClient<PaginatedResponse<AdminRoomItem>>('admin/rooms', {
        params: roomParams,
      }),
    enabled: hasPermission('inventory.read') && activeTab === 'rooms',
  });

  const {
    data: bedsData,
    isLoading: isLoadingBeds,
    error: bedsError,
    refetch: refetchBeds,
    isFetching: isFetchingBeds,
  } = useQuery({
    queryKey: queryKeys.inventory.beds(bedParams),
    queryFn: () =>
      apiClient<PaginatedResponse<AdminBedItem>>('admin/beds', {
        params: bedParams,
      }),
    enabled: hasPermission('inventory.read') && activeTab === 'beds',
  });

  // Room status mutation
  const roomMutation = useMutation({
    mutationFn: async ({ id, status, reason }: { id: string; status: RoomStatus; reason: string }) => {
      return apiClient(`admin/rooms/${id}/status`, {
        method: 'PATCH',
        body: { status, reason },
      });
    },
    onSuccess: () => {
      toast.success('Room Status Updated', 'Room inventory status updated.');
      queryClient.invalidateQueries({ queryKey: ['admin', 'inventory'] });
      setEditingRoom(null);
      setMutationReason('');
      setMutationError(null);
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : 'Failed to update room status';
      setMutationError(msg);
      toast.error('Room Update Rejected', msg);
    },
  });

  // Bed status mutation
  const bedMutation = useMutation({
    mutationFn: async ({ id, status, reason }: { id: string; status: BedStatus; reason: string }) => {
      return apiClient(`admin/beds/${id}/status`, {
        method: 'PATCH',
        body: { status, reason },
      });
    },
    onSuccess: () => {
      toast.success('Bed Status Updated', 'Bed inventory status updated.');
      queryClient.invalidateQueries({ queryKey: ['admin', 'inventory'] });
      setEditingBed(null);
      setMutationReason('');
      setMutationError(null);
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : 'Failed to update bed status';
      setMutationError(msg);
      toast.error('Bed Update Rejected', msg);
    },
  });

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput.trim());
    if (activeTab === 'rooms') setRoomPage(1);
    else setBedPage(1);
  };

  if (!hasPermission('inventory.read')) {
    return <ForbiddenState requiredPermission="inventory.read" />;
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            Inventory Management
          </h1>
          <p className="text-xs text-muted">
            Cross-property room and bed inventory status, pricing in paise, and allocation invariants
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => (activeTab === 'rooms' ? refetchRooms() : refetchBeds())}
          disabled={isFetchingRooms || isFetchingBeds}
          className="gap-1.5 self-start sm:self-auto"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${
              isFetchingRooms || isFetchingBeds ? 'animate-spin' : ''
            }`}
          />
          Refresh
        </Button>
      </div>

      {/* Backend Invariant Guardrail Note */}
      <div className="flex items-start gap-2.5 rounded-lg border border-brand-gold/30 bg-brand-gold/5 p-3 text-xs text-foreground">
        <Info className="h-4 w-4 text-brand-gold shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong>Inventory Operational Invariant:</strong> Bed and Room states{' '}
          <code className="bg-surface px-1.5 py-0.5 rounded border border-border font-mono text-[11px]">
            OCCUPIED
          </code>{' '}
          and{' '}
          <code className="bg-surface px-1.5 py-0.5 rounded border border-border font-mono text-[11px]">
            RESERVED
          </code>{' '}
          are derived automatically from active tenant contracts and bookings. They cannot be forced
          manually. Status toggles are reserved for operational maintenance and blocking.
        </p>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={(val) => {
          setActiveTab(val as 'rooms' | 'beds');
          setSearch('');
          setSearchInput('');
        }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2">
          <TabsList className="bg-surface border border-border">
            <TabsTrigger value="rooms" className="gap-2 text-xs">
              <Home className="h-3.5 w-3.5" /> Rooms Inventory
            </TabsTrigger>
            <TabsTrigger value="beds" className="gap-2 text-xs">
              <BedIcon className="h-3.5 w-3.5" /> Beds Inventory
            </TabsTrigger>
          </TabsList>

          <div className="flex flex-wrap items-center gap-2">
            {activeTab === 'rooms' ? (
              <select
                aria-label="Room status filter"
                value={roomStatusFilter}
                onChange={(e) => {
                  setRoomStatusFilter(e.target.value as RoomStatus | 'all');
                  setRoomPage(1);
                }}
                className="h-8 rounded-md border border-border bg-surface px-2 py-0.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-gold"
              >
                <option value="all">All Room Statuses</option>
                <option value="AVAILABLE">AVAILABLE</option>
                <option value="OCCUPIED">OCCUPIED</option>
                <option value="PARTIALLY_OCCUPIED">PARTIALLY OCCUPIED</option>
                <option value="MAINTENANCE">MAINTENANCE</option>
                <option value="BLOCKED">BLOCKED</option>
                <option value="INACTIVE">INACTIVE</option>
              </select>
            ) : (
              <select
                aria-label="Bed status filter"
                value={bedStatusFilter}
                onChange={(e) => {
                  setBedStatusFilter(e.target.value as BedStatus | 'all');
                  setBedPage(1);
                }}
                className="h-8 rounded-md border border-border bg-surface px-2 py-0.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-gold"
              >
                <option value="all">All Bed Statuses</option>
                <option value="AVAILABLE">AVAILABLE</option>
                <option value="OCCUPIED">OCCUPIED</option>
                <option value="RESERVED">RESERVED</option>
                <option value="MAINTENANCE">MAINTENANCE</option>
                <option value="BLOCKED">BLOCKED</option>
              </select>
            )}

            {/* Search bar */}
            <form onSubmit={handleSearchSubmit} className="flex gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-2 h-3.5 w-3.5 text-muted" />
                <Input
                  placeholder={`Search ${activeTab}...`}
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  className="pl-8 h-8 text-xs w-48 sm:w-60"
                />
              </div>
              <Button type="submit" variant="secondary" size="sm" className="h-8">
                Search
              </Button>
            </form>
          </div>
        </div>

        {/* ROOMS TAB CONTENT */}
        <TabsContent value="rooms" className="space-y-4">
          {roomsError && <ErrorPanel error={roomsError} onRetry={() => refetchRooms()} />}

          <Card className="border-border">
            {isLoadingRooms ? (
              <div className="p-6 space-y-3">
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
              </div>
            ) : !roomsData || roomsData.data.length === 0 ? (
              <EmptyState
                title="No Rooms Found"
                description="No rooms match the current search or filters."
                isFiltered={Boolean(search)}
                onClearFilters={() => {
                  setSearch('');
                  setSearchInput('');
                  setRoomPage(1);
                }}
              />
            ) : (
              <div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Room Number</TableHead>
                      <TableHead>Property</TableHead>
                      <TableHead>Floor</TableHead>
                      <TableHead>Sharing Model</TableHead>
                      <TableHead>Base Rent</TableHead>
                      <TableHead>Beds</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {roomsData.data.map((room) => (
                      <TableRow key={room.id}>
                        <TableCell className="font-bold text-foreground">
                          Room {room.roomNumber}
                        </TableCell>
                        <TableCell className="text-xs">
                          <span className="font-medium text-foreground">
                            {room.property.name}
                          </span>
                        </TableCell>
                        <TableCell className="text-xs text-muted">
                          Floor {room.floor}
                        </TableCell>
                        <TableCell className="text-xs text-muted">
                          {room.sharingType.replace(/_/g, ' ')}
                        </TableCell>
                        <TableCell className="text-xs font-semibold text-foreground">
                          {formatPaise(room.baseRentPaise)}
                        </TableCell>
                        <TableCell className="text-xs">
                          <Badge variant="secondary" className="font-mono">
                            {room._count.beds} beds
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={room.status} />
                        </TableCell>
                        <TableCell className="text-right">
                          {hasPermission('inventory.write') && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => {
                                setEditingRoom(room);
                                setNextRoomStatus(
                                  ['AVAILABLE', 'MAINTENANCE', 'BLOCKED', 'INACTIVE'].includes(
                                    room.status,
                                  )
                                    ? room.status
                                    : 'AVAILABLE',
                                );
                                setMutationReason('');
                                setMutationError(null);
                              }}
                              title="Update Room Status"
                              className="h-8 w-8 text-muted hover:text-foreground"
                            >
                              <Settings2 className="h-4 w-4" />
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>

                <div className="border-t border-border p-2">
                  <PaginationControls
                    meta={roomsData.meta}
                    onPageChange={(p) => setRoomPage(p)}
                    onLimitChange={(l) => {
                      setLimit(l);
                      setRoomPage(1);
                    }}
                  />
                </div>
              </div>
            )}
          </Card>
        </TabsContent>

        {/* BEDS TAB CONTENT */}
        <TabsContent value="beds" className="space-y-4">
          {bedsError && <ErrorPanel error={bedsError} onRetry={() => refetchBeds()} />}

          <Card className="border-border">
            {isLoadingBeds ? (
              <div className="p-6 space-y-3">
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
              </div>
            ) : !bedsData || bedsData.data.length === 0 ? (
              <EmptyState
                title="No Beds Found"
                description="No beds match the current search or filters."
                isFiltered={Boolean(search)}
                onClearFilters={() => {
                  setSearch('');
                  setSearchInput('');
                  setBedPage(1);
                }}
              />
            ) : (
              <div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Bed Number</TableHead>
                      <TableHead>Room & Property</TableHead>
                      <TableHead>Monthly Rent</TableHead>
                      <TableHead>Deposit</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Current Resident</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {bedsData.data.map((bed) => {
                      const resident =
                        bed.occupancyRecords?.[0]?.resident?.user;

                      return (
                        <TableRow key={bed.id}>
                          <TableCell className="font-bold text-foreground">
                            Bed {bed.bedNumber}
                          </TableCell>
                          <TableCell className="text-xs">
                            <span className="font-medium text-foreground">
                              Room {bed.room.roomNumber}
                            </span>
                            <span className="text-muted block">
                              {bed.room.property.name}
                            </span>
                          </TableCell>
                          <TableCell className="text-xs font-semibold text-foreground">
                            {formatPaise(bed.monthlyRentPaise)}
                          </TableCell>
                          <TableCell className="text-xs text-muted">
                            {formatPaise(bed.depositPaise)}
                          </TableCell>
                          <TableCell>
                            <StatusBadge status={bed.status} />
                          </TableCell>
                          <TableCell className="text-xs">
                            {resident ? (
                              <div className="flex flex-col">
                                <span className="font-medium text-foreground">
                                  {resident.firstName} {resident.lastName || ''}
                                </span>
                                <span className="text-[10px] text-muted">
                                  {resident.mobile || resident.email}
                                </span>
                              </div>
                            ) : (
                              <span className="text-muted italic">Unassigned</span>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            {hasPermission('inventory.write') && (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                  setEditingBed(bed);
                                  setNextBedStatus(
                                    ['AVAILABLE', 'MAINTENANCE', 'BLOCKED'].includes(bed.status)
                                      ? bed.status
                                      : 'AVAILABLE',
                                  );
                                  setMutationReason('');
                                  setMutationError(null);
                                }}
                                title="Update Bed Status"
                                className="h-8 w-8 text-muted hover:text-foreground"
                              >
                                <Settings2 className="h-4 w-4" />
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>

                <div className="border-t border-border p-2">
                  <PaginationControls
                    meta={bedsData.meta}
                    onPageChange={(p) => setBedPage(p)}
                    onLimitChange={(l) => {
                      setLimit(l);
                      setBedPage(1);
                    }}
                  />
                </div>
              </div>
            )}
          </Card>
        </TabsContent>
      </Tabs>

      {/* Room Status Dialog */}
      {editingRoom && (
        <Dialog
          open={Boolean(editingRoom)}
          onOpenChange={(open) => !open && setEditingRoom(null)}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Update Room Status: Room {editingRoom.roomNumber}</DialogTitle>
              <DialogDescription>
                Transfer active occupants before changing room status. Occupancy statuses are derived
                and cannot be manually set.
              </DialogDescription>
            </DialogHeader>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (mutationReason.trim().length < 5) {
                  setMutationError('Audit reason must be at least 5 characters');
                  return;
                }
                roomMutation.mutate({
                  id: editingRoom.id,
                  status: nextRoomStatus,
                  reason: mutationReason.trim(),
                });
              }}
              className="space-y-4 py-2"
            >
              {mutationError && (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-md border border-error-border bg-error-bg p-3 text-xs text-error-text"
                >
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{mutationError}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Operational Room Status
                </label>
                <select
                  aria-label="Target room status"
                  value={nextRoomStatus}
                  onChange={(e) => setNextRoomStatus(e.target.value as RoomStatus)}
                  className="w-full h-9 rounded-md border border-border bg-surface px-3 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-gold"
                >
                  <option value="AVAILABLE">AVAILABLE</option>
                  <option value="MAINTENANCE">MAINTENANCE</option>
                  <option value="BLOCKED">BLOCKED</option>
                  <option value="INACTIVE">INACTIVE</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                  <span>Audit Rationale (Required)</span>
                  <span className="text-[10px] text-muted">Min 5 characters</span>
                </label>
                <Textarea
                  placeholder="Operational reason for changing this room status..."
                  value={mutationReason}
                  onChange={(e) => {
                    setMutationReason(e.target.value);
                    if (mutationError) setMutationError(null);
                  }}
                  rows={3}
                />
              </div>

              <DialogFooter className="gap-2 sm:gap-0">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditingRoom(null)}
                  disabled={roomMutation.isPending}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="gold" isLoading={roomMutation.isPending}>
                  Confirm Room Status
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {/* Bed Status Dialog */}
      {editingBed && (
        <Dialog
          open={Boolean(editingBed)}
          onOpenChange={(open) => !open && setEditingBed(null)}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Update Bed Status: Bed {editingBed.bedNumber}</DialogTitle>
              <DialogDescription>
                Resolve active resident tenancies and bookings before changing bed status. Occupancy is
                contract-derived.
              </DialogDescription>
            </DialogHeader>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (mutationReason.trim().length < 5) {
                  setMutationError('Audit reason must be at least 5 characters');
                  return;
                }
                bedMutation.mutate({
                  id: editingBed.id,
                  status: nextBedStatus,
                  reason: mutationReason.trim(),
                });
              }}
              className="space-y-4 py-2"
            >
              {mutationError && (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-md border border-error-border bg-error-bg p-3 text-xs text-error-text"
                >
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{mutationError}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Operational Bed Status
                </label>
                <select
                  aria-label="Target bed status"
                  value={nextBedStatus}
                  onChange={(e) => setNextBedStatus(e.target.value as BedStatus)}
                  className="w-full h-9 rounded-md border border-border bg-surface px-3 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-gold"
                >
                  <option value="AVAILABLE">AVAILABLE</option>
                  <option value="MAINTENANCE">MAINTENANCE</option>
                  <option value="BLOCKED">BLOCKED</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                  <span>Audit Rationale (Required)</span>
                  <span className="text-[10px] text-muted">Min 5 characters</span>
                </label>
                <Textarea
                  placeholder="Operational reason for changing this bed status..."
                  value={mutationReason}
                  onChange={(e) => {
                    setMutationReason(e.target.value);
                    if (mutationError) setMutationError(null);
                  }}
                  rows={3}
                />
              </div>

              <DialogFooter className="gap-2 sm:gap-0">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditingBed(null)}
                  disabled={bedMutation.isPending}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="gold" isLoading={bedMutation.isPending}>
                  Confirm Bed Status
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
