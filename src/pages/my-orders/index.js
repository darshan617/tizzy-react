import MyOrders from "@/components/my-orders/MyOrders";
import Layout from "@/components/Layout/Layout";
import Head from "next/head";
import React from "react";

const MyOrdersPage = () => {
  return (
    <>
      <Head>
        <title>My Orders | Tizzy</title>
      </Head>
      <Layout>
        <MyOrders />
      </Layout>
    </>
  );
};

export default MyOrdersPage;
