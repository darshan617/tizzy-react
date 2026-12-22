import MyProfile from "@/components/my-profile/MyProfile";
import Layout from "@/components/Layout/Layout";
import Head from "next/head";
import React from "react";

const MyProfilePage = () => {
  return (
    <>
      <Head>
        <title>My Profile | Tizzy</title>
      </Head>
      <Layout>
        <MyProfile />
      </Layout>
    </>
  );
};

export default MyProfilePage;
