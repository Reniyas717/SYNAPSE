# Research paper draft | A protocol for assessing assisted programming

## Abstract
Synapse implements three levels of programming support to investigate whether faster completion carries over to unaided problem solving. This paper specifies an experiment. No participants have been recruited and there are no empirical results.

## Question and hypothesis
Can staged hints reduce completion time relative to independent practice while preserving delayed correctness relative to unrestricted support? The primary endpoint is performance on an unseen unaided variant after seven days.

## Method
Obtain consent and establish the course approval process before recruitment. Give a baseline task, stratify by prior experience and randomize students within strata to one of three modes. Fix task order across arms or counterbalance it. Record software revision, model, programming language, time limit and allowed resources. Pilot task difficulty before selecting sample size. Use the same time limit and test suite in each arm.

## Measurement
Count passing participants divided by assigned participants for the delayed task. Report missing follow-ups separately and run a complete-case sensitivity analysis. For practice, report completion proportions and median time among successful submissions together. Record timeouts explicitly. Have two blinded assessors independently score correctness, termination and boundary reasoning from zero to two each. Resolve disagreements and report assessor agreement. Never substitute a missing viva score with zero.

## Analysis
Compare delayed pass proportions with confidence intervals. Estimate differences between adaptive and control and between adaptive and unrestricted. Predefine a noninferiority margin and sample size before enrollment. Do not infer equivalent learning from a nonsignificant result. Avoid repeated-attempt bias by retaining the first assigned attempt per participant and task.

## Threats and ethics
Practice effects, outside assistance, network delays and model drift can change outcomes. The application permits self-selection and client-reported results. Supervise the protocol and distribute unseen tasks separately. Keep identifiers apart from exports. The student dashboard describes one history and cannot establish causal effects.

## Source
Chris Lopes, AI-Powered Programming: Achieving Efficiency Without Compromising Learning, seminar report supplied with the project, chapters 4, 5 and 7 and Appendix A.