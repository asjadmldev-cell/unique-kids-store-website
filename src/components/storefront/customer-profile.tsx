"use client";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Mail, MapPin, Phone, UserRound } from "lucide-react";
import type { CustomerSession } from "@/features/storefront/customer-types";
import styles from "./customer-profile.module.css";

export function CustomerProfileDetails({ user }: { user: CustomerSession }) {
  return <div className={styles.profile}>
    <section className={styles.details} aria-labelledby="profile-details-heading">
      <div className={styles.heading}><span><UserRound size={22} /></span><div><h2 id="profile-details-heading">Personal information</h2><p>Your account and contact details.</p></div></div>
      <dl>
        <div><dt><UserRound size={16} />Full name</dt><dd>{user.name}</dd></div>
        <div><dt><Phone size={16} />Mobile number</dt><dd>{user.phone}<span className={styles.verified}><CheckCircle2 size={13} />Verified</span></dd></div>
        <div><dt><Mail size={16} />Email address</dt><dd>{user.email || <span className={styles.empty}>Not added</span>}</dd></div>
      </dl>
    </section>
    <Link href="/account/addresses" className={styles.address}><span><MapPin size={23} /></span><div><strong>Delivery addresses</strong><p>View and manage your saved delivery details.</p></div><ArrowRight size={20} /></Link>
  </div>;
}
