import React, { useEffect, useState } from "react";
import { getUserDashboardApi } from "../services/userService";
import { useNavigate } from "react-router-dom";

const UserDashboard = () => {
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const res = await getUserDashboardApi();
      setData(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="p-6">Loading...</div>;

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold">
        Welcome, {data.user.name}
      </h1>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card title="Active Orders" value={data.stats.active_orders} />
        <Card title="Total Orders" value={data.stats.total_orders} />
        <Card title="Measurements" value={data.stats.measurements} />
        <Card title="My Designs" value={data.stats.designs} />
      </div>

      {data.latest_order && (
        <div
          onClick={() => navigate(`/orders/${data.latest_order.id}`)}
          className="cursor-pointer bg-white border rounded-xl p-5 shadow hover:shadow-md"
        >
          <h3 className="font-semibold">Latest Order</h3>
          <p className="text-sm text-gray-500">
            Order #{data.latest_order.id}
          </p>
          <span className="inline-block mt-2 px-3 py-1 text-sm rounded-full bg-blue-100 text-blue-700">
            {data.latest_order.status}
          </span>
        </div>
      )}
    </div>
  );
};

export default UserDashboard;

const Card = ({ title, value }: any) => (
  <div className="bg-white border rounded-xl p-4 shadow-sm">
    <p className="text-sm text-gray-500">{title}</p>
    <h2 className="text-2xl font-bold">{value}</h2>
  </div>
);
