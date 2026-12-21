import { useEffect } from "react";
import EnquiryForm from "../components/EnquiryForm";
import { PageHero } from "../components/Sections";

export default function Contact() {
  useEffect(() => {
    document.title = "Contact | CSecure";
  }, []);
  return (
    <>
      <PageHero
        eyebrow="Contact"
        title="Sales, service &"
        gold="dealer enquiries"
        text="Send us your question and our team will get back to you during support hours."
        crumbs={[{ label: "Contact" }]}
      />
      <section className="section" style={{ paddingTop: 56 }}>
        <div className="wrap">
          <EnquiryForm />
        </div>
      </section>
    </>
  );
}
