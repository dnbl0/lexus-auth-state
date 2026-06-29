import { Car } from "./icons";
import { VehicleCard } from "./VehicleCard";
import type { Vehicle } from "../data/vehicles";
import { useFlyout } from "../flyout/FlyoutProvider";

export function VehiclesGarage({
  onSelect,
  vehicles,
  canAddVehicle = true,
}: {
  onSelect: (v: Vehicle) => void;
  vehicles: Vehicle[];
  canAddVehicle?: boolean;
}) {
  const { open: openFlyout, pendingVehicles } =
    useFlyout();
  const allVehicles = [...vehicles, ...pendingVehicles];

  return (
    <div className="garage">
      <header className="pagehead pagehead--bordered">
        <div className="shell">
          <p className="eyebrow eyebrow--muted">
            <span className="tick" /> My Lexus
          </p>
          <div className="pagehead__titlerow">
            <h1 className="page-title">Your Vehicles</h1>
            <div className="garage__headright">
              <span className="garage__count">
                {allVehicles.length}{" "}
                {allVehicles.length === 1 ? "vehicle" : "vehicles"} linked
              </span>
              <button
                type="button"
                className="btn btn--ghost btn--pill garage__add"
                disabled={!canAddVehicle}
                onClick={() => canAddVehicle && openFlyout("add-vehicle")}
              >
                <Car width={16} height={16} /> Add a vehicle
              </button>
            </div>
          </div>
        </div>
      </header>

      {allVehicles.length === 0 && (
        <div className="shell garage__empty">
          <p className="garage__emptyhead">No vehicles linked yet.</p>
          <p className="garage__emptybody">
            {canAddVehicle
              ? "Link your first Lexus to unlock service booking, Encore benefits and connected-vehicle features."
              : "This account doesn't have Lexus ownership access. Switch back to your owner account to manage vehicles."}
          </p>
        </div>
      )}

      <div className="shell garage__grid">
        {allVehicles.map((v) => {
          const isPending = !!v.pending;
          return (
            <VehicleCard
              key={v.id}
              vehicle={v}
              title={`${v.year !== "—" ? `${v.year} ` : ""}${v.name}`}
              ctaLabel="View vehicle"
              onClick={isPending ? undefined : () => onSelect(v)}
              showStatus={!isPending}
              pending={isPending}
              badge={isPending ? { label: "Pending", pending: true } : undefined}
              extraMeta={[
                { label: "Odometer", value: v.odometer },
                {
                  label: "Next service",
                  value: v.nextService ? v.nextService.split(" · ")[0] : "—",
                },
              ]}
            />
          );
        })}
      </div>
    </div>
  );
}
