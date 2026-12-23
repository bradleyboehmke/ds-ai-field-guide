# Podcast script: Responsible ML

Draft for review. No audio has been made from it.

- **Lesson:** [Responsible ML](/paths/ml/responsible-ml.qmd)
- **Hosts:** Maya leads the explanation. Theo asks the questions a student would, and pushes back. Both names are placeholders for AI voices.
- **Format:** each paragraph is one turn, starting with the speaker's name. Numbers and abbreviations are written the way they should be spoken. Lines in square brackets are directions, not speech.

## Opening

**Theo:** Say you're building a model to screen job applicants. You want it to be fair, so you leave race out of the data completely. The model never sees it. Problem solved?

**Maya:** No. And the reason why is most of what we're talking about today.

**Theo:** This is the Data Science and AI Field Guide, in audio. I'm Theo.

**Maya:** And I'm Maya. We're both AI-generated voices, reading a script based on the lesson called Responsible ML, from the machine learning path. You don't need a screen for this one. There's no code in it.

**Theo:** So where does this fit? If you've done the lesson before it, Before You Build, you already know to ask a clear question, pick honest metrics, and check for leakage.

**Maya:** Right, and a model can pass all of that and still go wrong in ways accuracy doesn't measure. We'll take three questions. Is it fair? Is personal data protected? And can you explain it?

## Is it fair?

**Theo:** Start with the hiring model. How does it end up unfair if nobody told it to be?

**Maya:** A model learns whatever patterns are in its data. It can't tell which ones are about the job and which ones are history. Bias gets in four common ways. The first is historical bias, where the past decisions themselves were unfair. Train on ten years of hiring decisions, and the model learns who used to get hired.

**Theo:** Which isn't the same as who'd be good at the job.

**Maya:** Exactly. Second is representation bias. Some group has too few rows, so the model never learns it well. Overall accuracy can look great while the smallest group gets much worse predictions.

**Theo:** And the average hides it. What's third?

**Maya:** Measurement bias. The thing you measured is skewed. People use arrest counts to stand in for crime, but arrests also record where police patrol.

**Theo:** And the fourth has to be the one from the opening.

**Maya:** It is. Proxies. A proxy is a column that looks neutral but stands in for one you'd never use. You took race out, but you left zip code in. Neighborhoods are often segregated, so zip code carries much of the same information.

**Theo:** Okay, so I drop zip code too.

**Maya:** Then what about university name? That can carry race and family income. Gaps in employment? Those can carry gender, because caregiving falls more often on women. They can carry disability too. And a handful of ordinary columns can sometimes rebuild the protected one together, even when no single column gives it away.

**Theo:** So I can't get to fair by crossing things off a list.

**Maya:** No, and Amazon is the best-known example. Starting in twenty fourteen, it built a model to rate resumes from one to five stars. The model learned from ten years of resumes, most of them from men. Reuters reported that it taught itself to mark down resumes containing the word "women's," as in "women's chess club captain."

**Theo:** Did they give it gender as a column?

**Maya:** They didn't. Those words were the proxy. The team edited the model to ignore them, but nobody could be sure it wouldn't find quieter ones. Amazon dropped the project, and said its recruiters had never relied on the rankings alone.

**Theo:** Then how would you ever know a model is fair?

**Maya:** You measure what it does. Run it on past applicants it hasn't trained on, split the results by group, and compare two things. First, how often does each group get the good outcome? That's called the selection rate. Second, how often is the model wrong for each group?

**Theo:** Why both? If the selection rates match, isn't that enough?

**Maya:** Two groups can be picked at the same rate while the model misses qualified people in one group far more often. You'd never see that from the selection rate.

**Theo:** Hang on, though. To split the results by gender, I need to know gender. We were trying to keep it out.

**Maya:** You keep it out of the model, not out of the building. Store the protected columns separately. The model never trains on them. Then you join them back on afterward, to check the results. A team that deletes them completely can't measure fairness at all.

**Theo:** That's the opposite of what I'd have done. All right, so I've measured a gap. How big is too big?

**Maya:** In US hiring, there's a rule of thumb from nineteen seventy-eight called the four-fifths rule. Take each group's selection rate and divide it by the highest group's rate. If you land below eighty percent, the process gets a closer look.

**Theo:** Let me try one. The model picks thirty percent of the men and fifteen percent of the women. Fifteen divided by thirty is one half. So fifty percent, and the line is eighty.

**Maya:** Well below it. Now, it's a screening test, not a verdict. Passing doesn't prove a model is fair, and failing doesn't prove it's illegal. What it gives you is a number that someone has to look at.

**Theo:** And if the decision is a big one? Hiring, a loan, medical care?

**Maya:** Then keep a person in the loop, someone who sees the recommendation, can question it, and makes the final call. The model can sort thousands of applications in a minute. A person can catch the cases where its patterns are wrong for the individual in front of them.

## Is personal data protected?

**Theo:** Second question. Is personal data protected? My instinct is that you delete the names and you're done.

**Maya:** Let's test that. Picture a city of a hundred thousand people. How many share your exact date of birth, including the year?

**Theo:** [pause] A few?

**Maya:** About three. Now keep only the ones in your zip code.

**Theo:** Probably me. So anyone who knows my birthday and roughly where I live can find my row, and then read everything else in it.

**Maya:** And it's happened. In nineteen ninety-seven, a graduate student at MIT named Latanya Sweeney took a Massachusetts dataset of state employees' hospital visits. The names had been removed. She bought the Cambridge voter list for twenty dollars and matched the two on birth date, sex and zip code.

**Theo:** And found somebody.

**Maya:** She found the governor's medical records.

**Theo:** For twenty dollars.

**Maya:** Her later study estimated that those three facts alone single out eighty-seven percent of Americans. So before a dataset leaves your team, make the values coarser. Use birth year instead of birth date, or three digits of the zip code instead of five. Or don't share a copy at all.

**Theo:** Better still, don't collect it in the first place?

**Maya:** That's the starting point: use only the columns the model needs. Europe's privacy law, GDPR, calls that data minimization. Collect what you need for a stated purpose, and don't quietly reuse it for something else. The US has no single law like it. It has rules for particular kinds of data, like health records, plus state laws such as California's.

**Theo:** So far, this is all about what goes into the model. Can what comes out be a problem?

**Maya:** Yes. In twenty twelve, the New York Times described how Target built a score that guessed whether a shopper was pregnant. It used about twenty-five products, things like unscented lotion and vitamin supplements, so the company could send baby coupons early.

**Theo:** Nobody told Target anything medical.

**Maya:** No, the model inferred it. The story included a father who complained that his teenage daughter was getting coupons for cribs. He later learned she was pregnant.

**Theo:** So the coupons told him before she did.

**Maya:** That's why you ask what a model's output says about a person, and not only what goes in. The same caution covers AI assistants. Share column names and descriptions, never the rows, and only with a tool your employer allows.

## Can you explain it?

**Theo:** Third question. Can you explain it? Is this a legal thing, or a nice thing to have?

**Maya:** Sometimes it's the law. In the US, a lender who denies you credit has to tell you the specific main reasons. "Your debt is too high compared with your income" counts. "You didn't meet our standards" doesn't.

**Theo:** What if the bank says, "Sorry, the algorithm is complicated"?

**Maya:** The Consumer Financial Protection Bureau answered that in twenty twenty-two. Complexity is no excuse. If a lender can't say why its algorithm denied someone, it can't use that algorithm.

**Theo:** So what does an explanation look like?

**Maya:** There are two kinds. A global explanation describes the whole model: which features drive its predictions overall. A manager or a regulator asks for that. A local explanation describes one decision: why this applicant got this answer.

**Theo:** So if I've been denied a loan, I don't much care what drives the model on average. I want the local one.

**Maya:** And the Apple Card shows what happens when it's missing. In twenty nineteen, soon after the card launched, a software entrepreneur posted that his credit limit was twenty times his wife's, even though they filed joint tax returns. Customer service couldn't explain the difference.

**Theo:** Was the model discriminating?

**Maya:** New York's financial regulator investigated the bank behind the card, and found no unlawful discrimination. Women and men with similar credit records got similar outcomes. But nobody had given customers the reasons, and the report faulted that lack of transparency.

**Theo:** So the model passed the review, and people still didn't trust it.

**Maya:** Because nobody could tell them why. There's a practical reason to care, too. You can't fix a bias you can't see, so explaining a model is also how you debug it.

**Theo:** Doesn't that push you toward less accurate models?

**Maya:** Sometimes. A slightly less accurate model that you can explain, or that treats groups more evenly, is often the better choice. Make that trade on purpose, and write down why.

## Putting an AI assistant to work

**Theo:** Could I hand the fairness check to an AI assistant?

**Maya:** Part of it. The lesson tries this with a made-up bank that wants to rank job applicants. The assistant got the list of columns, and it did well. It threw out zip code, commute distance, university name and employment gaps. It even warned that the labels were past human decisions. It said to use four columns, including years of experience and typing speed.

**Theo:** Sounds like a good review. What's the catch?

**Maya:** It only read column names. So in the example, the bank trains a model on those four features and measures it. The model would interview forty-one percent of the men and twenty-eight percent of the women.

**Theo:** Twenty-eight over forty-one. That's a bit under seventy percent, so it's below the four-fifths line. And gender wasn't in there anywhere.

**Maya:** One likely carrier is years of experience. If the women in the pool have more career interruptions, the model ranks them lower. The labels are another suspect.

**Theo:** So the review was good, and the model still wasn't fair.

**Maya:** The review is a start. Measuring is how you find out.

## Check yourself

**Theo:** Let's see what stuck. I'll ask three questions and leave a gap after each, so you can answer out loud. If you're on a bus, maybe answer quietly.

**Theo:** One. A team removes race from its data and says the model can't be biased. What did they miss?

[pause 5 seconds]

**Maya:** Proxies, like zip code. Biased labels, too. They need to compare outcomes by group.

**Theo:** Two. A table has no names, but it keeps birth date, zip code and gender. Is it anonymous?

[pause 5 seconds]

**Maya:** No. Together, those often point to one person.

**Theo:** Three. A customer is denied a loan and asks why. Do they need a global explanation or a local one?

[pause 5 seconds]

**Maya:** Local. They're owed the reasons for their own decision.

## Closing

**Theo:** So, before a model that decides about people goes live, there are three questions. Is it fair? Measure it by group.

**Maya:** Is personal data protected? Collect less, and don't trust a missing name column.

**Theo:** And can you explain it? Work out how before you choose the model, not after someone asks.

**Maya:** When you're back at a screen, open the Responsible ML lesson in the Field Guide. It has the pictures, the sources for every story we told, and practice problems, including one where you review a model that flags students at risk of dropping out.

**Theo:** Thanks for listening.
