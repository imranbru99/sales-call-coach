import bcrypt from "bcryptjs";
import { prisma } from "../src/lib/prisma";
import { PERMISSIONS, STAFF_DENIED } from "../src/lib/constants";
import { SEED_TRACKS, STRONG_TRANSCRIPT, THIN_TRANSCRIPT } from "../src/lib/samples";
import { coachCall } from "../src/lib/coach-run";

async function main() {
  await prisma.job.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.actionItem.deleteMany();
  await prisma.callHit.deleteMany();
  await prisma.call.deleteMany();
  await prisma.talkTrack.deleteMany();
  await prisma.contactMessage.deleteMany();
  await prisma.blogPost.deleteMany();
  await prisma.mediaAsset.deleteMany();
  await prisma.testimonial.deleteMany();
  await prisma.pricingPlan.deleteMany();
  await prisma.setting.deleteMany();
  await prisma.rolePermission.deleteMany();
  await prisma.user.deleteMany();
  await prisma.permission.deleteMany();
  await prisma.role.deleteMany();

  const permissions = [];
  for (const item of PERMISSIONS) {
    permissions.push(await prisma.permission.create({ data: item }));
  }

  const adminRole = await prisma.role.create({
    data: {
      key: "ADMIN",
      name: "Administrator",
      description: "Full control of people, roles, settings, and the queue.",
    },
  });
  const staffRole = await prisma.role.create({
    data: {
      key: "STAFF",
      name: "Manager",
      description: "Reviews every call and the console, and cannot change roles or delete users.",
    },
  });
  const userRole = await prisma.role.create({
    data: {
      key: "USER",
      name: "Rep",
      description: "Logs their own calls, saves action items, and reads their inbox.",
    },
  });

  await prisma.rolePermission.createMany({
    data: permissions.map((permission) => ({ roleId: adminRole.id, permissionId: permission.id })),
  });
  await prisma.rolePermission.createMany({
    data: permissions
      .filter((permission) => !STAFF_DENIED.includes(permission.key))
      .map((permission) => ({ roleId: staffRole.id, permissionId: permission.id })),
  });

  const password = (value: string) => bcrypt.hash(value, 10);
  const nadia = await prisma.user.create({
    data: {
      name: "Nadia Rahman",
      email: "admin@callcoach.test",
      passwordHash: await password("Admin12345!"),
      roleId: adminRole.id,
      title: "Sales operations",
      timezone: "Asia/Dhaka",
    },
  });
  await prisma.user.create({
    data: {
      name: "Owen Blake",
      email: "staff@callcoach.test",
      passwordHash: await password("Staff12345!"),
      roleId: staffRole.id,
      title: "Sales manager",
      timezone: "Europe/London",
    },
  });
  const lena = await prisma.user.create({
    data: {
      name: "Lena Ortiz",
      email: "user@callcoach.test",
      passwordHash: await password("User12345!"),
      roleId: userRole.id,
      title: "Account executive",
      timezone: "America/New_York",
    },
  });

  await prisma.setting.createMany({
    data: [
      { key: "coachEnabled", value: "true" },
      { key: "orgName", value: "Callstead" },
      { key: "supportEmail", value: "hello@callstead.test" },
    ],
  });

  await prisma.pricingPlan.createMany({
    data: [
      {
        name: "Bench",
        slug: "bench",
        priceCents: 0,
        interval: "month",
        description: "For one rep who wants the transcript to leave with a score.",
        features: JSON.stringify(["One rep desk", "Five talk tracks", "Summary from opening and close", "Local job queue"]),
        sortOrder: 0,
        active: true,
      },
      {
        name: "Floor",
        slug: "floor",
        priceCents: 2400,
        interval: "month",
        description: "For a manager who reviews the whole floor and exports the week.",
        features: JSON.stringify(["Every call on one desk", "Manager console", "CSV export", "Audit log", "coachEnabled flag"]),
        highlighted: true,
        sortOrder: 1,
        active: true,
      },
      {
        name: "Desk",
        slug: "desk",
        priceCents: 4800,
        interval: "month",
        description: "For a team that keeps roles, keywords, and the journal in one place.",
        features: JSON.stringify(["Custom roles", "Permission matrix", "Editable talk tracks", "Journal and media library", "Named administrator"]),
        sortOrder: 2,
        active: true,
      },
    ],
  });

  await prisma.testimonial.createMany({
    data: [
      {
        quote: "I can see which calls never asked about budget without replaying the hour. The missing line is the coaching.",
        author: "Helen Cho",
        role: "Sales manager",
        company: "Northwind Logistics",
      },
      {
        quote: "The score is boring in the best way. The same transcript always lands on the same number, so the team argues about the call, not the tool.",
        author: "Marcus Adeyemi",
        role: "Enablement lead",
        company: "Harbor Tools",
      },
      {
        quote: "We stopped ending Friday with a pile of notes and no next step. The action list is the last thing on the page.",
        author: "Sofia Berg",
        role: "Account executive",
        company: "Fieldnote",
      },
    ],
  });

  await prisma.blogPost.create({
    data: {
      slug: "score-the-tracks-you-can-name",
      title: "Score the tracks you can name",
      excerpt: "A call is easier to coach when the missing question has a name.",
      published: true,
      publishedAt: new Date(2026, 10, 12, 9, 0, 0),
      authorId: nadia.id,
      content: `A summary that sounds polished can still hide a skipped budget question. Callstead keeps the summary short on purpose. It starts with the first substantive line, ends with the last, and then quotes the line that hit each talk track.

The score is a count. Present tracks divided by the number of tracks, times 100. Five tracks and four hits is 80. A thin intro that only books a follow-up is 20. The number is not a forecast. It is a checklist the rep can see before they write the recap.

Managers edit the phrases. If the team says investment instead of budget, add the phrase. The next score uses the new list. Nothing is sent to a model, so the rule you wrote is the rule that runs.`,
    },
  });

  await prisma.blogPost.create({
    data: {
      slug: "paste-the-transcript-you-already-have",
      title: "Paste the transcript you already have",
      excerpt: "The desk does not dial, record, or take an audio file.",
      published: true,
      publishedAt: new Date(2026, 11, 1, 9, 0, 0),
      authorId: lena.id,
      content: `Reps already leave calls with a transcript from the tool their company chose. Callstead starts there. Paste the text, name the account, and save.

There is no dialer on this desk and no upload that tries to turn a recording into words. If the transcript is thin, the score is thin. That is the point. A ten-minute intro that never asks what happens today should not look like a discovery call.

Save the action item in the same view. The proposal, the working session, the deck you promised: each one gets a due date and a status. The queue can rescore the call later with CALL_COACH. npm run jobs and the button on Admin, Jobs run that same worker.`,
    },
  });

  await prisma.mediaAsset.create({
    data: {
      filename: "mark.svg",
      mimeType: "image/svg+xml",
      sizeBytes: 420,
      url: "/brand/mark.svg",
      alt: "Callstead mark",
      uploadedById: nadia.id,
    },
  });

  await prisma.contactMessage.create({
    data: {
      name: "Jordan Hale",
      email: "jordan@fieldnote.test",
      company: "Fieldnote",
      topic: "pilot",
      message: "We have eight reps and a shared transcript folder. Can a manager see every score without giving them the right to delete accounts?",
      status: "new",
    },
  });

  for (const track of SEED_TRACKS) {
    await prisma.talkTrack.create({ data: { ...track } });
  }

  const strong = await prisma.call.create({
    data: {
      account: "Northwind Logistics",
      title: "Discovery with Maya Chen",
      transcript: STRONG_TRANSCRIPT,
      happenedAt: new Date(2026, 11, 2, 15, 0, 0),
      createdById: lena.id,
      summary: "",
      score: 0,
    },
  });
  const thin = await prisma.call.create({
    data: {
      account: "Harbor Tools",
      title: "Intro with Sam Okonkwo",
      transcript: THIN_TRANSCRIPT,
      happenedAt: new Date(2026, 11, 4, 9, 30, 0),
      createdById: lena.id,
      summary: "",
      score: 0,
    },
  });

  const strongResult = await coachCall(strong.id, { actorId: nadia.id, notify: false });
  const thinResult = await coachCall(thin.id, { actorId: nadia.id, notify: false });
  if (strongResult.score !== 100) throw new Error(`Seeded strong call scored ${strongResult.score}, expected 100.`);
  if (thinResult.score !== 20) throw new Error(`Seeded thin call scored ${thinResult.score}, expected 20.`);

  await prisma.actionItem.createMany({
    data: [
      {
        callId: strong.id,
        title: "Send the Northwind proposal",
        dueOn: new Date(Date.UTC(2026, 11, 8, 12, 0, 0)),
        status: "open",
        ownerId: lena.id,
      },
      {
        callId: strong.id,
        title: "Book the Thursday working session",
        dueOn: new Date(Date.UTC(2026, 11, 6, 12, 0, 0)),
        status: "open",
        ownerId: lena.id,
      },
      {
        callId: thin.id,
        title: "Email the overview deck to Sam Okonkwo",
        dueOn: new Date(Date.UTC(2026, 11, 5, 12, 0, 0)),
        status: "open",
        ownerId: lena.id,
      },
    ],
  });

  await prisma.notification.create({
    data: {
      userId: lena.id,
      title: "Harbor Tools scored 20",
      body: "Only the next step is present. Discovery, budget, timeline, and competitor are missing.",
      href: `/calls/${thin.id}`,
    },
  });

  await prisma.job.create({
    data: {
      type: "CALL_COACH",
      payload: JSON.stringify({ callId: thin.id, requestedBy: nadia.id }),
      status: "pending",
      runAt: new Date(),
    },
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error: unknown) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
