// Metadata-only references may cross the Worker boundary; question content stays in the Worker.
export function toPrivateQuestionReference(question,validForCram=false){
  if(!question?.id)return null;
  return {
    id:question.id,
    type:question.type,
    category:question.category,
    lectureId:question.lectureId,
    masteryEligible:question.masteryEligible!==false,
    validForCram:Boolean(validForCram)
  };
}
